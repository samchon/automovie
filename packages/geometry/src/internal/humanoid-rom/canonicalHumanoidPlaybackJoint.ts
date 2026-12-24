import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "./DEFAULT_HUMANOID_ROM";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";

/**
 * Resolve the canonical humanoid joint axes and baseline ROM constraint for a
 * stored bone name (aliasing `*HalluxProximal` to `*Toes`). Returns `undefined`
 * for non-canonical or unconstrained bones.
 */
export function canonicalHumanoidPlaybackJoint(
  bone: string,
): { readonly axes: IAutoMovieJointAxes; readonly constraint: IAutoMovieJointConstraint } | undefined {
  const canonical: string = bone.replace(/HalluxProximal$/u, "Toes");
  if (!Object.hasOwn(DEFAULT_HUMANOID_ROM, canonical)) return undefined;
  const key = canonical as AutoMovieHumanoidBone;
  const constraint = DEFAULT_HUMANOID_ROM[key];
  if (!constraint) return undefined;
  return {
    axes: HUMANOID_JOINT_AXES[key] ?? DEFAULT_JOINT_AXES,
    constraint,
  };
}
