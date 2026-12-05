import {
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  IAutoMovieProductionFrameRate,
  IAutoMovieQuaternion,
  IAutoMovieShot,
  IAutoMovieShotCoverage,
  IAutoMovieVector3,
  type IAutoMovieCameraCoverageEntry,
  type IAutoMovieCameraFrameEntry,
  type IAutoMovieCompileCameraCoverage,
  type IAutoMovieCompileCameraMove,
  type IAutoMovieFilmOptics,
  type IAutoMovieResolveCameraAt,
  type IAutoMovieResolveLensAt,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineFramingAimFraction } from "./AutoMovieEngineFramingAimFraction";
import { AutoMovieEngineFramingHeightFraction } from "./AutoMovieEngineFramingHeightFraction";
import { AutoMovieEngineProduction } from "./AutoMovieEngineProduction";
import { BACK } from "../internal/camera-moves/BACK";
import { FALLBACK_FRAME_RATE } from "../internal/camera-moves/FALLBACK_FRAME_RATE";
import type { ICameraKey } from "../internal/camera-moves/ICameraKey";
import type { IFramedSpan } from "../internal/camera-moves/IFramedSpan";
import { ORBIT_DEGREES } from "../internal/camera-moves/ORBIT_DEGREES";
import { PUSH_IN_FROM } from "../internal/camera-moves/PUSH_IN_FROM";
import { PUSH_IN_TO } from "../internal/camera-moves/PUSH_IN_TO";
import { SAME_INSTANT } from "../internal/camera-moves/SAME_INSTANT";
import { STEP_SECONDS } from "../internal/camera-moves/STEP_SECONDS";
import { TRUCK_DISTANCE } from "../internal/camera-moves/TRUCK_DISTANCE";
import { UP } from "../internal/vectors/vector3/UP";
import { WHIP_SECONDS } from "../internal/camera-moves/WHIP_SECONDS";
import { frameKeyTimes } from "../internal/camera-moves/frameKeyTimes";
import { samePose } from "../internal/camera-moves/samePose";

/** Compile camera moves and coverage and resolve a camera and its lens over time. */
export namespace AutoMovieEngineCamera {
  /**
   * Compile a camera's `frame` entries into one clip of its world translation
   * and rotation, the deterministic shot grammar.
   *
   * Framing fixes the distance and the aim. The frame must show the framing's
   * {@link AutoMovieEngineFramingHeightFraction} multiple of the subject's
   * height vertically and of its width (twice `radius`) horizontally, each by
   * the pinhole fit `d = (visible / 2) / tan(half-angle)`, and the camera
   * stands at whichever distance is larger. It aims at
   * {@link AutoMovieEngineFramingAimFraction} of the height above the subject's
   * base. The camera approaches along its staged bearing, the direction from
   * the aim point to the staged camera, so the side staging chose is kept and
   * only the distance is solved; a camera staged on the aim point uses +Z.
   *
   * Move picks the path over the span `[start, start + duration]`, clipped to
   * the shot, where an `"auto"` duration runs to the next entry's start or the
   * shot end:
   *
   * - `static` holds one framed key at the start.
   * - `push-in` dollies from 1.25 to 0.8 times the framed distance, eased in and
   *   out.
   * - `orbit` swings 45 degrees about world up around the start aim, eased in and
   *   out.
   * - `truck` slides one framed distance toward the camera's screen-left while
   *   looking at the subject, eased in and out and riding the subject's
   *   animated base when it has one; a camera staged straight above or below
   *   uses world -X as screen-left.
   * - `follow` re-frames against the animated base at every key, or holds one
   *   framed key for an unsampled subject. Authored lookahead changes aim by
   *   reading the subject ahead of the key time up to the shot end. Translation
   *   uses the current sample.
   * - `whip` keeps the staged position and turns from the staged rotation onto
   *   the aim within 0.2 seconds, without solving a distance.
   *
   * Push-in, orbit, truck and follow are keyed at the span's ends and at every
   * delivery frame between them, the shot-local instants `k × denominator /
   * numerator` of `frameRate`. Keys are linear, so each delivered frame lands
   * on the path itself and the speed between frames is the eased path's own,
   * with no step from coarser sampling.
   *
   * An entry that is followed by another holds its last pose until its span
   * ends. An entry that starts where an earlier entry of positive span ended
   * continues from the pose the camera reached, taking its bearing and starting
   * distance from that position. A push-in, orbit, truck or sampled follow then
   * eases from the reached distance to its own framing's end distance, 0.8
   * times the framed distance for a push-in and the framed distance otherwise,
   * so it reverses only when that authored end lies farther out. A static
   * entry, or a follow of an unsampled subject, keeps the reached pose under
   * the previous entry's framing; under a different framing, an authored
   * re-frame, it takes its own framed distance. A continuing entry whose first
   * pose differs from the reached one, by a re-frame or a new aim, steps there:
   * the reached pose stays as its own key 1e-6 s before the start, so the
   * change is not spread over the previous entry. A gap between two entries
   * plays as a linear re-frame. A key landing within 1e-9 s of the previous one
   * otherwise replaces it, so a later entry at the same instant as a zero-span
   * one wins. Entries must be sorted by `start` and must not overlap, which
   * `performShot` checks. Returns null for no entries, and throws an `Error`
   * for a framing or move outside the grammar, an invalid `frameRate`, or a
   * frame index that is not a safe integer.
   *
   * @param props.clipId - Id the returned clip carries.
   * @param props.camera - The staged camera: its id names the tracks, its
   *   vertical field of view sets the fit, and its transform sets the bearing
   *   and the whip's position.
   * @param props.entries - Frame actions with their resolved subjects.
   * @param props.shotDuration - Shot length in seconds; the clip's duration.
   * @param props.aspect - Frame width over height for the horizontal fit. A
   *   camera states only its vertical field of view, so without this a subject
   *   with a `radius` cannot be fitted across the delivered frame. Omitted,
   *   non-finite or non-positive, it is 1, an assumed square frame; a narrower
   *   portrait output requires its actual aspect and is not bounded by that
   *   fallback. A subject with no `radius` is unaffected.
   * @param props.frameRate - Exact delivery frame rate the moving paths are
   *   keyed at; omitted, 24 frames per second.
   */
  export function compileCameraMove(
    props: IAutoMovieCompileCameraMove.IProps,
  ): IAutoMovieClip | null {
    const { clipId, camera, entries, shotDuration }: typeof props = props;
    if (entries.length === 0) return null;
    const halfY: number = Math.tan(((camera.fovY / 2) * Math.PI) / 180);
    const aspect: number =
      props.aspect !== undefined && props.aspect > 0 ? props.aspect : 1;
    const halfX: number = halfY * aspect;
    const rate: IAutoMovieProductionFrameRate = AutoMovieEngineProduction.canonicalProductionFrameRate(
      props.frameRate ?? FALLBACK_FRAME_RATE,
    );

    const keys: ICameraKey[] = [];
    function push(
      t: number,
      pos: IAutoMovieVector3,
      rot: IAutoMovieQuaternion,
    ): void {
      const last: ICameraKey | undefined = keys[keys.length - 1];
      // A zero-width segment would divide the sampler's local time by zero.
      if (last !== undefined && t <= last.t + SAME_INSTANT)
        keys[keys.length - 1] = { t: last.t, pos, rot };
      else keys.push({ t, pos, rot });
    }

    /*
     * Start an entry at `t`: from a reached pose it differs from, keep that pose
     * as its own key just before `t`, so the change is a step at `t` and not a
     * ramp across the previous entry, which replacing the reached key would be.
     */
    function begin(
      t: number,
      pos: IAutoMovieVector3,
      rot: IAutoMovieQuaternion,
      reached: ICameraKey | null,
    ): void {
      if (reached === null || samePose(reached, pos, rot)) {
        push(t, pos, rot);
        return;
      }
      const prior: ICameraKey | undefined = keys[keys.length - 2];
      const before: number =
        prior === undefined
          ? t - STEP_SECONDS
          : Math.max(t - STEP_SECONDS, (prior.t + t) / 2);
      keys[keys.length - 1] = { t: before, pos: reached.pos, rot: reached.rot };
      keys.push({ t, pos, rot });
    }

    // The previous entry's span and framing; its last key is the pose the
    // camera reached when it ends.
    let previous: IFramedSpan | null = null;
    entries.forEach((entry: IAutoMovieCameraFrameEntry, i: number): void => {
      const { action, subject }: IAutoMovieCameraFrameEntry = entry;
      const t0: number = action.start;
      const t1: number =
        action.duration === "auto"
          ? (entries[i + 1]?.action.start ?? shotDuration)
          : Math.min(t0 + action.duration, shotDuration);
      const reached: ICameraKey | null =
        previous !== null &&
        previous.t1 > previous.t0 + SAME_INSTANT &&
        t0 <= previous.t1 + SAME_INSTANT
          ? keys[keys.length - 1]!
          : null;
      const reframed: boolean =
        previous !== null && previous.framing !== action.framing;
      previous = { t0, t1, framing: action.framing };

      if (
        !Object.prototype.hasOwnProperty.call(
          AutoMovieEngineFramingAimFraction,
          action.framing,
        )
      )
        throw new Error(`unknown camera framing "${String(action.framing)}"`);
      const aimOffset: number =
        subject.height * AutoMovieEngineFramingAimFraction[action.framing];
      function aimOf(base: IAutoMovieVector3): IAutoMovieVector3 {
        return {
          x: base.x,
          y: base.y + aimOffset,
          z: base.z,
        };
      }
      const aim0: IAutoMovieVector3 = aimOf(subject.base);
      if (action.move === "whip") {
        const origin: ICameraKey = reached ?? {
          t: t0,
          pos: camera.transform.translation,
          rot: camera.transform.rotation,
        };
        push(t0, origin.pos, origin.rot);
        push(
          Math.min(t0 + WHIP_SECONDS, t1),
          origin.pos,
          lookRotation(AutoMovieEngineVector3.subtract(aim0, origin.pos)),
        );
        holdUntil(t1, i);
        return;
      }

      // A figure binds on height and a mass on width; `radius` is absent or zero
      // for a single body, which leaves the vertical fit alone.
      const fraction: number =
        AutoMovieEngineFramingHeightFraction[action.framing];
      const width: number = (subject.radius ?? 0) * 2;
      const distance: number = Math.max(
        (subject.height * fraction) / 2 / halfY,
        (width * fraction) / 2 / halfX,
      );

      // A continuing entry starts at the reached offset from its own aim. A
      // moving one eases from that distance to its own framing's end distance,
      // so it reverses only when that authored end lies farther out. A hold
      // keeps the reached distance unless its framing differs from the previous
      // entry's, an authored re-frame that steps to its own framed distance.
      const toReached: IAutoMovieVector3 | null =
        reached === null
          ? null
          : AutoMovieEngineVector3.subtract(reached.pos, aim0);
      const reach: number =
        toReached === null ? 0 : AutoMovieEngineVector3.length(toReached);
      const continues: boolean = reach >= SAME_INSTANT;
      const holds: boolean =
        action.move === "static" ||
        (action.move === "follow" && subject.at === null);
      const fromDistance: number =
        continues && !(holds && reframed)
          ? reach
          : action.move === "push-in"
            ? distance * PUSH_IN_FROM
            : distance;
      const toDistance: number = holds
        ? fromDistance
        : action.move === "push-in"
          ? distance * PUSH_IN_TO
          : distance;

      const toCamera: IAutoMovieVector3 = continues
        ? toReached!
        : AutoMovieEngineVector3.subtract(camera.transform.translation, aim0);
      const bearing: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(toCamera) < 1e-9
          ? { x: 0, y: 0, z: 1 }
          : AutoMovieEngineVector3.normalize(toCamera);
      const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(bearing, UP);
      const screenLeft: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(side) < 1e-9
          ? { x: -1, y: 0, z: 0 }
          : AutoMovieEngineVector3.normalize(side);

      /*
       * Fit position to the current base and orient toward the selected aim base.
       */
      function framedAt(
        base: IAutoMovieVector3,
        d: number,
        aimBase: IAutoMovieVector3 = base,
      ): ICameraKey {
        const aim: IAutoMovieVector3 = aimOf(base);
        const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          aim,
          AutoMovieEngineVector3.scale(bearing, d),
        );
        const target: IAutoMovieVector3 = aimBase === base ? aim : aimOf(aimBase);
        return {
          t: 0,
          pos,
          rot: lookRotation(AutoMovieEngineVector3.subtract(target, pos)),
        };
      }

      /*
       * Eased progress of a key time through the span; a zero span is complete.
       */
      const easeInOut: (u: number) => number =
        AutoMovieEngineMotionSampling.prepareEase("easeInOut");
      function eased(t: number): number {
        return easeInOut(t1 > t0 ? (t - t0) / (t1 - t0) : 1);
      }

      /*
       * Camera distance from the aim at a key time, eased from start to end.
       */
      function distanceAt(t: number): number {
        return fromDistance + (toDistance - fromDistance) * eased(t);
      }

      /*
       * Write one key, the span's first through begin.
       */
      function key(
        t: number,
        pos: IAutoMovieVector3,
        rot: IAutoMovieQuaternion,
      ): void {
        if (t === t0) begin(t, pos, rot, reached);
        else push(t, pos, rot);
      }

      switch (action.move) {
        case "static": {
          const k: ICameraKey = framedAt(subject.base, fromDistance);
          key(t0, k.pos, k.rot);
          break;
        }
        case "push-in": {
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const f: ICameraKey = framedAt(subject.base, distanceAt(t));
            key(t, f.pos, f.rot);
          }
          break;
        }
        case "orbit": {
          const swingBy: (degrees: number) => IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareAxisAngle(UP);
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const swing: IAutoMovieQuaternion = swingBy(
              ORBIT_DEGREES * eased(t),
            );
            const u: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
              swing,
              bearing,
            );
            const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              aim0,
              AutoMovieEngineVector3.scale(u, distanceAt(t)),
            );
            key(t, pos, lookRotation(AutoMovieEngineVector3.subtract(aim0, pos)));
          }
          break;
        }
        case "truck": {
          // Travel is perpendicular to the bearing, so the staged depth holds;
          // stage the camera on the other side for rightward travel.
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const base: IAutoMovieVector3 = subject.at?.(t) ?? subject.base;
            const aim: IAutoMovieVector3 = aimOf(base);
            const pos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              framedAt(base, distanceAt(t)).pos,
              AutoMovieEngineVector3.scale(
                screenLeft,
                distance * TRUCK_DISTANCE * eased(t),
              ),
            );
            key(t, pos, lookRotation(AutoMovieEngineVector3.subtract(aim, pos)));
          }
          break;
        }
        case "follow": {
          if (subject.at === null) {
            const k: ICameraKey = framedAt(subject.base, fromDistance);
            key(t0, k.pos, k.rot);
            break;
          }
          const lookahead: number = action.lookahead ?? 0;
          for (const t of frameKeyTimes(t0, t1, rate)) {
            const base: IAutoMovieVector3 = subject.at(t);
            const aimTime: number = Math.min(t + lookahead, shotDuration);
            // Sample the current base before a future read can reuse its storage.
            const f: ICameraKey =
              aimTime > t
                ? framedAt({ ...base }, distanceAt(t), subject.at(aimTime))
                : framedAt(base, distanceAt(t));
            key(t, f.pos, f.rot);
          }
          break;
        }
        default:
          throw new Error(`unknown camera frame move "${String(action.move)}"`);
      }
      holdUntil(t1, i);
    });

    /*
     * Hold the last pose to a span's end when another entry follows it.
     */
    function holdUntil(t1: number, i: number): void {
      const last: ICameraKey = keys[keys.length - 1]!;
      if (i + 1 < entries.length && t1 > last.t + SAME_INSTANT)
        keys.push({ t: t1, pos: last.pos, rot: last.rot });
    }

    const times: number[] = keys.map((k: ICameraKey): number => k.t);
    return {
      id: clipId,
      name: null,
      duration: shotDuration,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: camera.id, path: "translation" },
          times,
          values: keys.flatMap((k: ICameraKey): number[] => [
            k.pos.x,
            k.pos.y,
            k.pos.z,
          ]),
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: camera.id, path: "rotation" },
          times: [...times],
          values: keys.flatMap((k: ICameraKey): number[] => [
            k.rot.x,
            k.rot.y,
            k.rot.z,
            k.rot.w,
          ]),
          interpolation: "linear",
        },
      ],
    };
  }

  /**
   * Compile one coverage take: the alternate angle another staged camera plays
   * over a beat, as an {@link IAutoMovieShotCoverage} record.
   *
   * The camera clip comes from {@link compileCameraMove} with this camera as its
   * parameter, so the side staging gave it is the side the angle plays from,
   * and `cameraIntent` lists each entry's intent in entry order. The intent is
   * guide metadata for a render host and never feeds the solve. Entries must be
   * sorted by `start` and must not overlap, as for the hero take; an empty list
   * yields a locked-off take with `cameraMotion: null` and no intent spans.
   * Throws whatever {@link compileCameraMove} throws for a framing or move
   * outside the grammar.
   */
  export function compileCameraCoverage(
    props: IAutoMovieCompileCameraCoverage.IProps,
  ): IAutoMovieShotCoverage {
    return {
      camera: props.camera.id,
      cameraMotion: compileCameraMove({
        clipId: props.clipId,
        camera: props.camera,
        entries: props.entries,
        shotDuration: props.shotDuration,
        aspect: props.aspect,
        frameRate: props.frameRate,
      }),
      cameraIntent: props.entries.map(
        (entry: IAutoMovieCameraCoverageEntry): IAutoMovieCameraIntent =>
          entry.intent,
      ),
    };
  }

  /**
   * The rotation that points a camera's −Z down `direction` while keeping its
   * horizon level.
   *
   * A shortest-arc rotation from −Z rolls the frame on an off-axis aim; this
   * one builds the standard look-at basis instead, with camera `+Z =
   * −direction`, `x = up × z` and `y = z × x`, so the camera's local X stays
   * horizontal. When the normalized aim's cross product with up has length
   * below `1e-6`, world `+Z` is the reference and the roll is whatever that
   * reference gives. A zero direction states no aim and answers the identity,
   * the camera's rest orientation looking down −Z with a level horizon. Finite
   * direction length does not matter; finite inputs yield a unit quaternion up
   * to rounding, while a non-finite component yields a non-finite result.
   *
   * @param direction World-space direction to look along, any non-zero length.
   * @returns The camera's world rotation.
   */
  export function lookRotation(
    direction: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(direction),
      -1,
    );
    if (z.x === 0 && z.y === 0 && z.z === 0)
      return AutoMovieEngineQuaternion.identity();
    let x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(UP, z);
    if (AutoMovieEngineVector3.length(x) < 1e-6)
      x = AutoMovieEngineVector3.cross(BACK, z);
    x = AutoMovieEngineVector3.normalize(x);
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.cross(z, x);
    // Not `readBasisQuaternion`: this copy has no X-dominant branch. An aim
    // parallel to up reaches trace 0 with X dominant, where the shared kernel
    // would take another Shepperd branch and round differently, changing baked
    // camera rotations.
    const trace: number = x.x + y.y + z.z;
    if (trace > 0) {
      const s: number = Math.sqrt(trace + 1) * 2;
      return AutoMovieEngineQuaternion.normalize({
        w: s / 4,
        x: (y.z - z.y) / s,
        y: (z.x - x.z) / s,
        z: (x.y - y.x) / s,
      });
    }
    if (y.y > z.z) {
      const s: number = Math.sqrt(1 + y.y - x.x - z.z) * 2;
      return AutoMovieEngineQuaternion.normalize({
        w: (z.x - x.z) / s,
        x: (y.x + x.y) / s,
        y: s / 4,
        z: (z.y + y.z) / s,
      });
    }
    const s: number = Math.sqrt(1 + z.z - x.x - y.y) * 2;
    return AutoMovieEngineQuaternion.normalize({
      w: (x.y - y.x) / s,
      x: (z.x + x.z) / s,
      y: (z.y + y.z) / s,
      z: s / 4,
    });
  }

  /**
   * Prepare a camera's world placement at shot-local `time`: its staged base transform
   * when the shot has no camera move, else the move's `translation` and
   * `rotation` tracks for the camera node sampled at `time`.
   *
   * A move that lacks one of the two tracks takes that component from the base.
   * Sampling follows {@link AutoMovieEngineSequence.prepareSampleClip}: time is clamped to the clip, or wrapped
   * when it loops, and an invalid time or a duplicated track throws. A
   * component taken from the base is the base's own object, not a copy.
   *
   * @param base The staged camera node's translation and rotation.
   * @param cameraMotion The shot's camera clip, or `null` for a static camera.
   * @param cameraId Node id whose tracks are read from the clip.
   * @param time Shot-local seconds.
   * @returns The lens position in metres and its world rotation.
   */
  export function prepareResolveCameraAt(
    base: IAutoMovieResolveCameraAt.IBase,
    cameraMotion: IAutoMovieShot["cameraMotion"],
    cameraId: string,
  ): (time: number) => IAutoMovieResolvedCamera {
    if (cameraMotion === null)
      return (): IAutoMovieResolvedCamera => ({
        position: base.translation,
        rotation: base.rotation,
      });
    const clip: AutoMovieEngineSequence.ISampleClip =
      AutoMovieEngineSequence.prepareSampleClip(cameraMotion);
    const positionAt: number = clip.keys.indexOf(
      AutoMovieEngineResolve.channelKey({
        kind: "node",
        node: cameraId,
        path: "translation",
      }),
    );
    const rotationAt: number = clip.keys.indexOf(
      AutoMovieEngineResolve.channelKey({
        kind: "node",
        node: cameraId,
        path: "rotation",
      }),
    );
    return (time: number): IAutoMovieResolvedCamera => {
      const sampled: IAutoMovieSampledChannel[] = clip.sample(time);
      const position: number[] | undefined = sampled[positionAt]?.value;
      const rotation: number[] | undefined = sampled[rotationAt]?.value;
      return {
        position:
          position === undefined
            ? base.translation
            : { x: position[0]!, y: position[1]!, z: position[2]! },
        rotation:
          rotation === undefined
            ? base.rotation
            : {
                x: rotation[0]!,
                y: rotation[1]!,
                z: rotation[2]!,
                w: rotation[3]!,
              },
      };
    };
  }

  /**
   * Resolve the lens a directly rendered frame draws at one shot-local second:
   * the authored stop and the focused depth.
   *
   * The active intent is the one with the greatest `start` at or before the
   * second. It resolves `null`, a frame drawn sharp at every depth, when no
   * intent has started, when the active intent authored no `fNumber`, when it
   * names no lens subject, or when the focused depth is not in front of the
   * camera.
   *
   * The focused depth of a mark `P` is its distance along the camera's forward
   * axis, `(P − C) · forward`, in metres, measured from where the camera stands
   * at this second, so a dolly toward a fixed mark shortens it. Inside a pull
   * the depth eases from the first mark's `z0` to the second's `z1` as `z0 +
   * (z1 − z0) × s(u)`, with `u = (t − start) / (end − start)` and `s(u) = u²(3
   * − 2u)`, which starts and lands with zero rate as a focus puller's hand
   * does; before `start` the first mark holds and after `end` the second. Marks
   * are world points recorded when the shot was compiled, so a subject that
   * walks away from its mark goes soft: there is no follow focus.
   *
   * @param props The shot's intents, the second and the camera's placement.
   * @returns The stop and the focused depth, or null.
   */
  export function resolveAutoMovieLensAt(
    props: IAutoMovieResolveLensAt.IProps,
  ): IAutoMovieFilmOptics.ILens | null {
    let active: IAutoMovieCameraIntent | null = null;
    for (const intent of props.intents)
      if (
        intent.start <= props.time &&
        (active === null || intent.start > active.start)
      )
        active = intent;
    if (active === null || active.fNumber === undefined || active.focus === null)
      return null;

    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.forward,
    );
    function depth(mark: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(mark, props.position),
        forward,
      );
    }
    const near: number = depth(active.focus);
    const pull: IAutoMovieCameraIntent["focusPull"] = active.focusPull;
    let focusDistance: number = near;
    if (pull !== undefined && props.time > pull.start) {
      const u: number = Math.min(
        1,
        (props.time - pull.start) / (pull.end - pull.start),
      );
      focusDistance = near + (depth(pull.to) - near) * u * u * (3 - 2 * u);
    }
    return focusDistance > 0
      ? { fNumber: active.fNumber, focusDistance }
      : null;
  }
}
