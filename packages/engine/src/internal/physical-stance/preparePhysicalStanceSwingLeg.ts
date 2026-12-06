import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicalStanceSwing } from "../../physics/AutoMovieEnginePhysicalStanceSwing";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { length as lengthVector3, subtract } from "../vectors/vector3";
import type { IPhysicalStanceSwingLegPart } from "./IPhysicalStanceSwingLegPart";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";

export function preparePhysicalStanceSwingLeg(
  profile: IAutoMoviePhysicalProfile,
  limb: IAutoMovieFootfallPattern.ILimb,
): (
  poses: readonly Pick<
    AutoMovieEngineXpbdBody,
    "translation" | "rotation"
  >[],
) => AutoMovieEnginePhysicalStanceSwing.ISwingLegResult {
  const first: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
    (joint: IAutoMoviePhysicalJoint): boolean =>
      joint.child === limb.chain[0],
  );
  const parentAt: number = first
    ? physicalSegmentIndex(profile, first.parent)
    : -1;
  const tipAt: number = physicalSegmentIndex(profile, limb.bone);
  const hipOf = preparePhysicalSupportPoint(
    first?.parentFrame.position,
  );
  const endOf = preparePhysicalSupportPoint(
    limb.localPoint ?? { x: 0, y: 0, z: 0 },
  );
  const torque: number = first
    ? Math.max(...first.axes.map((axis) => axis.maximumTorque))
    : 0;
  const parts: readonly IPhysicalStanceSwingLegPart[] = [
    ...limb.chain,
    ...(limb.contacts ?? []),
  ]
    .filter((bone, index, list) => list.indexOf(bone) === index)
    .flatMap((bone: string): IPhysicalStanceSwingLegPart[] => {
      const index: number = physicalSegmentIndex(profile, bone);
      const segment: IAutoMoviePhysicalSegment | undefined =
        profile.segments[index];
      return segment
        ? [{
            index,
            mass: segment.mass,
            center: preparePhysicalSupportPoint(
              segment.centerOfMass,
            ),
          }]
        : [];
    });
  return (
    poses: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[],
  ): AutoMovieEnginePhysicalStanceSwing.ISwingLegResult => {
    function pose(index: number): IAutoMovieRigidTransform | undefined {
      const rigid:
      | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
      | undefined = poses[index];
      return rigid
        ? { position: rigid.translation(), rotation: rigid.rotation() }
        : undefined;
    }
    const parent: IAutoMovieRigidTransform | undefined =
    first && pose(parentAt);
    const tip: IAutoMovieRigidTransform | undefined = pose(tipAt);
    if (!first || !parent || !tip) return { mass: 0, length: 0, torque: 0 };
    const hip: IAutoMovieVector3 = hipOf(parent);
    const end: IAutoMovieVector3 = endOf(tip);
    const length: number = lengthVector3(
      subtract(end, hip),
    );
    if (length <= 0) return { mass: 0, length: 0, torque: 0 };
    let moment: number = 0;
    for (const { index, center, mass } of parts) {
      const at: IAutoMovieRigidTransform | undefined = pose(index);
      if (!at) continue;
      moment +=
      mass *
      lengthVector3(
        subtract(center(at), hip),
      );
    }
    return {
      mass: moment / length,
      length,
      torque,
    };
  };
}
