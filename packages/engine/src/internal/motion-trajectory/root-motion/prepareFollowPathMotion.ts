import type {
  IAutoMovieFollowPathMotion,
  IAutoMovieKeyframe,
  IAutoMoviePathFrame,
  IAutoMoviePathLocomotion,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { FOLLOW_PATH_TURN_WINDOW } from "./FOLLOW_PATH_TURN_WINDOW";
import type { IFollowPathSegment } from "./IFollowPathSegment";
import { MOTION_ROOT_IDENTITY_ROTATION } from "./MOTION_ROOT_IDENTITY_ROTATION";
import { MOTION_ROOT_IDENTITY_SCALE } from "./MOTION_ROOT_IDENTITY_SCALE";
import { MOTION_ROOT_WORLD_UP } from "./MOTION_ROOT_WORLD_UP";
import { buildFollowPathSegments } from "./buildFollowPathSegments";
import { prepareFollowPathCornerHalfWindows } from "./prepareFollowPathCornerHalfWindows";
import { prepareFollowPathGroundHeight } from "./prepareFollowPathGroundHeight";
import { prepareFollowPathSegmentIndex } from "./prepareFollowPathSegmentIndex";
import { prepareFollowPathYaws } from "./prepareFollowPathYaws";

/** Bake an admitted polyline and its corner turns onto the clip's root. */
export function prepareFollowPathMotion(
  props: IAutoMovieFollowPathMotion.IProps,
): IAutoMoviePathLocomotion {
  const turnWindow: number = props.turnWindow ?? FOLLOW_PATH_TURN_WINDOW;
  if (props.speed <= 0) throw new Error("path speed must be positive");
  if (props.gait.duration <= 0)
    throw new Error("path gait duration must be positive");
  if (turnWindow < 0) throw new Error("path turn window must be non-negative");

  const segments: IFollowPathSegment[] = buildFollowPathSegments(
    props.waypoints,
  );
  const last: IFollowPathSegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const cycles: number = Math.max(
    1,
    Math.round(length / (props.speed * props.gait.duration)),
  );
  const duration: number = cycles * props.gait.duration;
  if (duration <= 0) throw new Error("path duration must be positive");
  // Detects arithmetic overflow of the baked cycle count, not an invalid input.
  if (duration === Infinity)
    throw new Error("path duration overflows binary64");
  const speed: number = length / duration;
  const locate: (s: number) => number = prepareFollowPathSegmentIndex(segments);
  const yaws: readonly ((s: number) => number)[] = prepareFollowPathYaws(
    segments,
    prepareFollowPathCornerHalfWindows(segments, turnWindow),
  );
  const groundHeight: (x: number, z: number) => number = prepareFollowPathGroundHeight(
    props.ground,
  );
  const yawRotation: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(MOTION_ROOT_WORLD_UP);

  const keyframes: IAutoMovieKeyframe[] = [];
  const frames: IAutoMoviePathFrame[] = [];
  for (let c: number = 0; c < cycles; ++c)
    for (const k of props.gait.keyframes) {
      // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
      // strictly increasing: the prior cycle's final frame covers the pose,
      // but the seam carries the incoming cycle's first-segment easing (#1012)
      if (c > 0 && k.time === 0) {
        const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
        keyframes[keyframes.length - 1] = {
          ...seam,
          easing: k.easing,
          bezier: k.bezier,
        };
        continue;
      }
      const time: number = c * props.gait.duration + k.time;
      const s: number = Math.min(length, speed * time);
      const index: number = locate(s);
      const seg: IFollowPathSegment = segments[index]!;
      const x: number = seg.x + seg.dirX * (s - seg.from);
      const z: number = seg.z + seg.dirZ * (s - seg.from);
      const y: number = groundHeight(x, z);
      const yawDeg: number = yaws[index]!(s);
      const facing: IAutoMovieQuaternion = yawRotation(yawDeg);
      const baseRoot: IAutoMovieKeyframe["pose"]["root"] = k.pose.root;
      frames.push({
        time,
        position: { x, y, z },
        yawDeg,
        tangent: {
          x: Math.sin(yawDeg * DEG2RAD),
          y: 0,
          z: Math.cos(yawDeg * DEG2RAD),
        },
      });
      // The gait's own root (a bob or sway) is model-frame data; rotate it by
      // the path facing before adding the world path position (#1012).
      const baseTranslation: IAutoMovieVector3 | undefined =
        baseRoot === null
          ? undefined
          : AutoMovieEngineQuaternion.rotateVector(
              facing,
              baseRoot.translation,
            );
      keyframes.push({
        ...k,
        time,
        pose: {
          ...k.pose,
          root: {
            translation: {
              x: (baseTranslation?.x ?? 0) + x,
              y: (baseTranslation?.y ?? 0) + y,
              z: (baseTranslation?.z ?? 0) + z,
            },
            rotation: AutoMovieEngineQuaternion.multiply(
              facing,
              baseRoot?.rotation ?? MOTION_ROOT_IDENTITY_ROTATION,
            ),
            scale: baseRoot?.scale ?? { ...MOTION_ROOT_IDENTITY_SCALE },
          },
        },
      });
    }

  return {
    motion: {
      id: props.id,
      skeleton: props.gait.skeleton,
      duration,
      loop: "none",
      keyframes,
      // The path bake repeats the gait cycle continuously (phase never resets
      // across corners), so the composite's stride clock is the gait's own.
      gaitCycle: props.gait.gaitCycle ?? {
        period: props.gait.duration,
        phaseAt: 0,
      },
    },
    frames,
    length,
    speed,
    cycles,
  };
}
