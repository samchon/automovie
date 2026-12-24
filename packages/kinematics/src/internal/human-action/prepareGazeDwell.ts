import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { prepareLook } from "./prepareLook";

type Observer = NonNullable<Parameters<typeof prepareLook>[8]>;
type Base = (
  second: number,
  left: boolean,
) => { root: Frame; joints: readonly Joint[] };
type Subject = { root: Frame; bones?: IAutoMovieResolvedBones | null };

const MIN_CERTIFICATION_SPLIT = 1e-4;
const MAX_CERTIFICATION_DEPTH = 14;
const EYE_FORWARD: Vector = { x: 0, y: 0, z: 1 };

/** Bind an already scheduled film-clock fixation to the same chain as an action look. */
export function prepareGazeDwell(
  dwell: prepareGazeDwell.IDwell, performer: string, root: Frame, entered: readonly Joint[],
  rig: IRig, tracks: Parameters<typeof prepareLook>[6], station?: Parameters<typeof prepareLook>[7],
  observe?: Observer, beneath?: Base, finalObserve?: Observer, pass?: "head" | "final",
): ReturnType<typeof prepareLook> {
  const frame = aim(dwell.target, performer, rig);
  if (!frame.success) return frame;
  const times = new Map([
    ["start", dwell.start],
    ["end", dwell.end],
  ]);
  return prepareLook(
    {
      type: "lookAt",
      props: {
        target: frame.value,
        start: "start",
        end: "end",
      },
    },
    times,
    performer,
    root,
    entered,
    rig,
    tracks,
    station,
    observe,
    undefined,
    {
      beneath,
      finalObserve,
      aside: dwell.aside,
      spanStart: dwell.spanStart,
      spanEnd: dwell.spanEnd,
      pass,
    },
  );
}

function aim(
  target: Context.IData<IAutoMovieMotionTarget>, performer: string, rig: IRig,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieCompilerFinding, null> {
  if (target.kind === "point") {
    const scale = target.frame === "stature" ? rig.stature : 1;
    if (scale === undefined || scale <= 0)
      return motionFailure("motion.gaze", "reference", performer, "a measured stature", "Missing gaze scale.");
    const transform = {
      position: V.scale(target.at, scale),
      rotation: Q.identity(),
    };
    return {
      success: true,
      value: target.frame === "world"
        ? { type: "world", transform }
        : { type: "offset", of: { type: "root" }, transform },
    };
  }
  if (target.kind === "none" || (target.kind === "person" && target.tangent))
    return motionFailure("motion.gaze", "reference", target.kind, "a resolved gaze point",
      "The requested virtual or surface-offset point has no bound carrier.");
  return {
    success: true,
    value: {
      type: "site",
      entity: target.kind === "self" ? performer : target.subject,
      site: target.kind === "prop" ? target.point : target.region,
    },
  };
}

interface IEyeSample {
  readonly position: Vector;
  readonly forward: Vector;
  readonly distance: number;
  readonly angle: number;
}

interface IInstantSample {
  readonly time: number;
  readonly target: Vector;
  readonly leftEye: IEyeSample;
  readonly rightEye: IEyeSample;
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
    pass?: "head" | "final";
  }

  /** Certify both displayed eye rays against the final carrier across the entire fixation interval. */
  export function verify(
    dwell: IDwell, performer: string, rig: IRig, read: (
      second: number,
      left: boolean,
    ) => Subject,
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
    const carrier = target.type === "site"
      ? observe(target.entity ?? performer, target.site)
      : undefined;
    const opening = target.type === "offset"
      ? read(dwell.start, false)
      : undefined;
    const fixed = target.type === "world"
      ? target.transform.position
      : target.type === "offset" && opening
        ? Rigid.preparePoint(opening.root)(target.transform.position)
        : undefined;

    function sampleEye(
      eye: "leftEye" | "rightEye",
      pose: Subject,
      local: Vector,
      time: number,
    ): IAutoMovieResult<IEyeSample, IAutoMovieCompilerFinding, null> {
      const bone = pose.bones?.[Index[eye]];
      if (!bone) return motionFailure("motion.gaze", "reference", eye,
        "a retained eye frame", "The displayed eye is unavailable.");
      const ray = V.subtract(local, bone.worldPosition);
      const distance = V.length(ray);
      const forwardLocal = Q.rotateVector(bone.worldRotation, EYE_FORWARD);
      const angle = Math.atan2(V.length(V.cross(forwardLocal, ray)), V.dot(forwardLocal, ray)) /
        Q.DEG2RAD;
      if (distance <= 0 || angle > Film.FILM_SITE_ATTITUDE)
        return motionFailure("motion.gaze", "reach", angle, "both eye rays within the film site tolerance",
          `${performer} ${eye} misses the final target at ${time} film seconds.`, [eye], {
            termination: "infeasible",
            witness: {
              task: `${performer}.${eye}`, filmSecond: time,
              orientationRadians: angle * Q.DEG2RAD,
              measured: angle, bound: Film.FILM_SITE_ATTITUDE, unit: "deg",
            },
          });
      const rootPos = pose.root.position;
      const worldPos = Q.rotateVector(pose.root.rotation, bone.worldPosition);
      worldPos.x = rootPos.x + worldPos.x;
      worldPos.y = rootPos.y + worldPos.y;
      worldPos.z = rootPos.z + worldPos.z;
      return {
        success: true,
        value: {
          position: worldPos,
          forward: Q.rotateVector(pose.root.rotation, forwardLocal),
          distance,
          angle,
        },
      };
    }

    function sampleAt(
      time: number,
      left: boolean,
    ): IAutoMovieResult<IInstantSample, IAutoMovieCompilerFinding, null> {
      const pose = !left && opening && time === dwell.start
        ? opening
        : read(time, left);
      const point = carrier?.(time, left).position ?? fixed;
      if (!point) return motionFailure("motion.gaze", "reference", performer,
        "a final gaze carrier", "The target cannot be resolved on the displayed pose.");
      const local = Q.rotateVector(
        Q.inverse(pose.root.rotation),
        V.subtract(point, pose.root.position),
      );
      const leftEye = sampleEye("leftEye", pose, local, time);
      if (!leftEye.success) return leftEye;
      const rightEye = sampleEye("rightEye", pose, local, time);
      if (!rightEye.success) return rightEye;
      return {
        success: true,
        value: {
          time,
          target: point,
          leftEye: leftEye.value,
          rightEye: rightEye.value,
        },
      };
    }

    function eyeCertified(
      ea: IEyeSample,
      eb: IEyeSample,
      dpTarget: number,
    ): boolean {
      const dpEye = V.length(V.subtract(eb.position, ea.position));
      const dForward = Math.atan2(V.length(V.cross(ea.forward, eb.forward)), V.dot(ea.forward, eb.forward)) /
        Q.DEG2RAD;
      const dShift = dpEye + dpTarget;
      const dMin = Math.min(ea.distance, eb.distance) - 0.5 * dShift;
      if (dMin <= 0) return false;
      const parallax = Math.atan2(0.5 * dShift, dMin) / Q.DEG2RAD;
      return Math.max(ea.angle, eb.angle) + 0.5 * dForward + parallax <=
        Film.FILM_SITE_ATTITUDE;
    }

    function certified(a: IInstantSample, b: IInstantSample): boolean {
      const dpTarget = V.length(V.subtract(b.target, a.target));
      return eyeCertified(a.leftEye, b.leftEye, dpTarget) &&
        eyeCertified(a.rightEye, b.rightEye, dpTarget);
    }

    const knots: number[] = [window[0]];
    for (let i = 0; i < keys.times.length; ++i) {
      const t = keys.times[i]!;
      if (t > window[0] && t < window[1]) knots.push(t);
    }
    knots.push(window[1]);
    if (knots.length === 2 && knots[0] === knots[1]) {
      const only = sampleAt(knots[0]!, false);
      return only.success ? { success: true, value: true } : only;
    }

    function checkSpan(
      a: IInstantSample, b: IInstantSample, depth: number,
    ): IAutoMovieResult<true, IAutoMovieCompilerFinding, null> {
      if (certified(a, b)) return { success: true, value: true };
      const span = b.time - a.time;
      if (depth >= MAX_CERTIFICATION_DEPTH || span <= MIN_CERTIFICATION_SPLIT) {
        const measured = Math.max(
          a.leftEye.angle,
          a.rightEye.angle,
          b.leftEye.angle,
          b.rightEye.angle,
        );
        return motionFailure(
          "motion.gaze",
          "uncertain",
          measured,
          "certified eye alignment across the full fixation interval",
          `${performer} gaze alignment could not be certified on [${a.time}, ${b.time}] film seconds.`,
          undefined,
          {
            termination: "exhausted",
            witness: {
              task: `${performer}.gaze`,
              filmSecond: 0.5 * (a.time + b.time),
              measured,
              bound: Film.FILM_SITE_ATTITUDE,
              unit: "deg",
            },
          },
        );
      }
      const mid = 0.5 * (a.time + b.time);
      const midLeft = sampleAt(mid, true);
      if (!midLeft.success) return midLeft;
      const midRight = sampleAt(mid, false);
      if (!midRight.success) return midRight;
      const first = checkSpan(a, midLeft.value, depth + 1);
      if (!first.success) return first;
      return checkSpan(midRight.value, b, depth + 1);
    }

    for (let i = 0; i + 1 < knots.length; ++i) {
      const a = sampleAt(knots[i]!, false);
      if (!a.success) return a;
      const b = sampleAt(knots[i + 1]!, true);
      if (!b.success) return b;
      const checked = checkSpan(a.value, b.value, 0);
      if (!checked.success) return checked;
    }
    return { success: true, value: true };
  }
}
