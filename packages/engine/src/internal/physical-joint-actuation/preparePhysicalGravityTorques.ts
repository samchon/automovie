import type {
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import type {
  IPhysicalGravityTorquesJoint,
} from "./IPhysicalGravityTorquesJoint";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function preparePhysicalGravityTorques(
  profile: IAutoMoviePhysicalProfile,
  order: readonly number[],
  links: readonly IAutoMovieEnginePhysicalBinding.ILink[],
  gravity: IAutoMovieVector3,
): (
  segments: readonly AutoMovieEngineXpbdBody[],
) => IAutoMoviePhysicalGravityTorques.IResult {
  const joints: readonly IPhysicalGravityTorquesJoint[] = order.map(
    (index: number): IPhysicalGravityTorquesJoint => ({
      index,
      link: links[index]!,
      parentFrame: profile.joints[index]!.parentFrame,
      childFrame: profile.joints[index]!.childFrame,
    }),
  );
  const children: ReadonlySet<number> = new Set(
    links.map(({ child }) => child),
  );
  const root: number = profile.segments.findIndex(
    (_: (typeof profile.segments)[number], index: number): boolean =>
      !children.has(index),
  );
  const masses = profile.segments.map((segment) => segment.mass);
  const subtreeMasses = [...masses];
  const jointMasses = joints.map(({ link }) => {
    const mass: number = subtreeMasses[link.child]!;
    subtreeMasses[link.parent]! += mass;
    return mass;
  });
  return (
    segments: readonly AutoMovieEngineXpbdBody[],
  ): IAutoMoviePhysicalGravityTorques.IResult => {
  /*
   * Counter actual downstream gravitational moments through the same bounded
   * joint motors. Joints arrive in postorder, so one mass/first-moment
   * accumulation includes every attachment in linear work. This is feed-forward
   * actuator demand, not an additional unbounded force or a change to any
   * physical mass or gravity.
   */
    const centers = masses.map((_, index) => segments[index]!.worldCom());
    const moments = masses.map((mass, index) =>
      scale(centers[index]!, mass),
    );
    const result: IAutoMovieVector3[] = [];
    const rotations: (IAutoMovieQuaternion | undefined)[] = [];
    function rotation(index: number): IAutoMovieQuaternion {
      rotations[index] ??= segments[index]!.rotation();
      return rotations[index]!;
    }
    for (const [place, { index, link, parentFrame, childFrame }] of joints.entries()) {
      const child: AutoMovieEngineXpbdBody = segments[link.child]!;
      const mass: number = jointMasses[place]!;
      const point: IAutoMovieVector3 = add(
        child.translation(),
        rotateVector(
          rotation(link.child),
          childFrame.position,
        ),
      );
      const torque: IAutoMovieVector3 = scale(
        cross(
          subtract(
            moments[link.child]!,
            scale(point, mass),
          ),
          gravity,
        ),
        -1,
      );
      result[index] = rotateVector(
      inverse(
        multiply(
          rotation(link.parent),
          parentFrame.rotation,
        ),
      ),
      torque,
    );
      moments[link.parent] = add(
      moments[link.parent]!,
      moments[link.child]!,
    );
    }
    const moment: IAutoMovieVector3 = subtract(
      moments[root]!,
      scale(centers[root]!, subtreeMasses[root]!),
    );
    return {
      joints: result,
      root: scale(
        cross(moment, gravity),
        -1,
      ),
    };
  };
}
