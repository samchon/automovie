import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { digitChains } from "./digitChains";
import { handPreset } from "./handPreset";

/**
 * A performer with the fingers of a hand in a named shape. An arm that works
 * with a fingertip is placed before the fingers are laid, so it reads them here.
 */
export function shapedHand(
  rig: IRig,
  actor: Reader.ISubject,
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
): Reader.ISubject {
  if (!rig.resolve || !rig.skeleton) return actor;
  const angles = handPreset(digitChains(side), shape);
  const base = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  const fingers: IAutoMovieJointPose[] = Object.values(digitChains(side)).flat().map((bone) => {
    const [flexion, abduction, twist] = angles[bone]!;
    return { bone, flexion, abduction, twist };
  });
  const pose = { ...base, joints: [...base.joints.filter(({ bone }) => !angles[bone]), ...fingers] };
  return { ...actor, bones: rig.resolve(pose), motion: { pose, expression: actor.motion?.expression ?? null } };
}
