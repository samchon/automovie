import {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieShot,
  IAutoMovieShotCoverage,
  IAutoMovieVector3,
  type IAutoMovieCompileCameraCoverage,
  type IAutoMovieCompileCameraMove,
  type IAutoMovieFilmOptics,
  type IAutoMovieResolveCameraAt,
  type IAutoMovieResolveLensAt,
  type IAutoMovieResolvedCamera,
} from "@automovie/interface";

import type { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import type { AutoMovieEngineFramingAimFraction } from "./AutoMovieEngineFramingAimFraction";
import type { AutoMovieEngineFramingHeightFraction } from "./AutoMovieEngineFramingHeightFraction";
import { compileCameraCoverage as compileCameraCoverageImplementation } from "../internal/camera-moves/compileCameraCoverage";
import { compileCameraMove as compileCameraMoveImplementation } from "../internal/camera-moves/compileCameraMove";
import { lookRotation as lookRotationImplementation } from "../internal/camera-moves/lookRotation";
import { prepareResolveCameraAt as prepareResolveCameraAtImplementation } from "../internal/camera-moves/prepareResolveCameraAt";
import { resolveLensAt } from "../internal/camera-moves/resolveLensAt";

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
    return compileCameraMoveImplementation(props);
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
    return compileCameraCoverageImplementation(props);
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
    return lookRotationImplementation(direction);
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
    return prepareResolveCameraAtImplementation(base, cameraMotion, cameraId);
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
    return resolveLensAt(props);
  }
}
