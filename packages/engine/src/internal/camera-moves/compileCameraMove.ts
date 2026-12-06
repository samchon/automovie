import {
  IAutoMovieClip,
  IAutoMovieProductionFrameRate,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieCameraFrameEntry,
  type IAutoMovieCompileCameraMove,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineFramingAimFraction } from "../../film/AutoMovieEngineFramingAimFraction";
import { AutoMovieEngineFramingHeightFraction } from "../../film/AutoMovieEngineFramingHeightFraction";
import { canonicalProductionFrameRate } from "../production-clock/canonicalProductionFrameRate";
import { UP } from "../vectors/vector3/UP";
import { FALLBACK_FRAME_RATE } from "./FALLBACK_FRAME_RATE";
import type { ICameraKey } from "./ICameraKey";
import type { IFramedSpan } from "./IFramedSpan";
import { ORBIT_DEGREES } from "./ORBIT_DEGREES";
import { PUSH_IN_FROM } from "./PUSH_IN_FROM";
import { PUSH_IN_TO } from "./PUSH_IN_TO";
import { SAME_INSTANT } from "./SAME_INSTANT";
import { STEP_SECONDS } from "./STEP_SECONDS";
import { TRUCK_DISTANCE } from "./TRUCK_DISTANCE";
import { WHIP_SECONDS } from "./WHIP_SECONDS";
import { frameKeyTimes } from "./frameKeyTimes";
import { lookRotation } from "./lookRotation";
import { samePose } from "./samePose";

export function compileCameraMove(
  props: IAutoMovieCompileCameraMove.IProps,
): IAutoMovieClip | null {
  const { clipId, camera, entries, shotDuration }: typeof props = props;
  if (entries.length === 0) return null;
  const halfY: number = Math.tan(((camera.fovY / 2) * Math.PI) / 180);
  const aspect: number =
    props.aspect !== undefined && props.aspect > 0 ? props.aspect : 1;
  const halfX: number = halfY * aspect;
  const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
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
