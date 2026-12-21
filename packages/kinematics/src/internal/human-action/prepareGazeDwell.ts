import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { prepareLook } from "./prepareLook";

type Observer = NonNullable<Parameters<typeof prepareLook>[8]>;
type Base = (second: number, left: boolean) => { root: Frame; joints: readonly Joint[] };
type Subject = { root: Frame; bones?: IAutoMovieResolvedBones | null };

function aim(
  target: Context.IData<IAutoMovieMotionTarget>, performer: string, rig: IRig,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieCompilerFinding, null> {
  if (target.kind === "point") {
    const scale = target.frame === "stature" ? rig.stature : 1;
    if (scale === undefined || !(scale > 0 && Number.isFinite(scale)))
      return motionFailure("motion.gaze", "reference", performer, "a measured stature", "Missing gaze scale.");
    const transform = { position: V.scale(target.at, scale), rotation: Q.identity() };
    return { success: true, value: target.frame === "world" ? { type: "world", transform } :
      { type: "offset", of: { type: "root" }, transform } };
  }
  if (target.kind === "none" || (target.kind === "person" && target.tangent))
    return motionFailure("motion.gaze", "reference", target.kind, "a resolved gaze point",
      "The requested virtual or surface-offset point has no bound carrier.");
  return { success: true, value: {
    type: "site", entity: target.kind === "self" ? performer : target.subject,
    site: target.kind === "prop" ? target.point : target.region,
  } };
}

/** Bind an already scheduled film-clock fixation to the same chain as an action look. */
export function prepareGazeDwell(
  dwell: prepareGazeDwell.IDwell, performer: string, root: Frame, entered: readonly Joint[],
  rig: IRig, tracks: Parameters<typeof prepareLook>[6], station?: Parameters<typeof prepareLook>[7],
  observe?: Observer, beneath?: Base, finalObserve?: Observer,
): ReturnType<typeof prepareLook> {
  const frame = aim(dwell.target, performer, rig);
  if (!frame.success) return frame;
  const times = new Map([["start", dwell.start], ["end", dwell.end]]);
  return prepareLook({ type: "lookAt", props: {
    target: frame.value, start: "start", end: "end",
  } }, times, performer, root, entered, rig, tracks, station, observe, undefined,
  { beneath, finalObserve, aside: dwell.aside, spanStart: dwell.spanStart, spanEnd: dwell.spanEnd });
}

export namespace prepareGazeDwell {
  export interface IDwell {
    spanStart?: number;
    spanEnd?: number;
    start: number;
    end: number;
    target: Context.IData<IAutoMovieMotionTarget>;
    aside?: "left" | "right" | "up" | "down" | "diagonalLeft" | "diagonalRight";
  }

  export interface IOverlay extends Pick<IDwell, "spanStart" | "spanEnd"> {
    beneath?: Base;
    finalObserve?: Observer;
    aside?: IDwell["aside"];
  }

  /** Check both displayed eye rays against the final carrier during full fixation. */
  export function verify(
    dwell: IDwell, performer: string, rig: IRig, read: (second: number, left: boolean) => Subject,
    observe: Observer, keys: NonNullable<ReturnType<typeof prepareLook>["value"]>,
  ): IAutoMovieResult<true, IAutoMovieCompilerFinding, null> {
    const window = keys.fixation;
    if (!window) return motionFailure("motion.gaze", "timing", performer,
      "a prepared fixation interval", "The eye movement has no bound clock.");
    // A span can start or finish partway through a saccade. Only the
    // portion at full influence has a fixation constraint.
    if (window[0] > window[1]) return { success: true, value: true };
    const frame = aim(dwell.target, performer, rig);
    if (!frame.success) return frame;
    const target = frame.value;
    const carrier = target.type === "site" ? observe(target.entity ?? performer, target.site) : undefined;
    const opening = target.type === "offset" ? read(dwell.start, false) : undefined;
    const fixed = target.type === "world" ? target.transform.position :
      target.type === "offset" && opening ? Rigid.preparePoint(opening.root)(target.transform.position) : undefined;
    for (const left of [false, true]) {
      const time = left ? window[1] : window[0];
      const pose = !left && opening && time === dwell.start ? opening : read(time, left);
      const point = carrier?.(time, left).position ?? fixed;
      if (!point) return motionFailure("motion.gaze", "reference", performer,
        "a final gaze carrier", "The target cannot be resolved on the displayed pose.");
      const local = Rigid.prepareLocalPoint(pose.root)(point);
      for (const eye of ["leftEye", "rightEye"] as const) {
        const bone = pose.bones?.[Index[eye]];
        if (!bone) return motionFailure("motion.gaze", "reference", eye,
          "a retained eye frame", "The displayed eye is unavailable.");
        const ray = V.subtract(local, bone.worldPosition);
        const forward = Q.rotateVector(bone.worldRotation, { x: 0, y: 0, z: 1 });
        const angle = Math.atan2(V.length(V.cross(forward, ray)), V.dot(forward, ray)) / Q.DEG2RAD;
        if (!(V.length(ray) > 0 && angle <= Film.FILM_SITE_ATTITUDE))
          return motionFailure("motion.gaze", "reach", angle, "both eye rays within the film site tolerance",
            `${performer} ${eye} misses the final target at ${time} film seconds.`, [eye]);
      }
    }
    return { success: true, value: true };
  }
}
