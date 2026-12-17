import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceHip } from "../../physics/dynamics/AutoMovieCorePhysicalStanceHip";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, dot, scale, subtract } from "../vectors/vector3";
import type { IPhysicalStanceHipTrunkMoment } from "./IPhysicalStanceHipTrunkMoment";
import type { IPhysicalStanceHipTrunkPart } from "./IPhysicalStanceHipTrunkPart";
import type { IPhysicalStanceHipTrunkTurning } from "./IPhysicalStanceHipTrunkTurning";
import type { IPhysicalStanceLimbHip } from "./IPhysicalStanceLimbHip";
import type { IPhysicalStanceLimbHipAxis } from "./IPhysicalStanceLimbHipAxis";
import { PHYSICAL_STANCE_BALANCE_LIFT } from "./PHYSICAL_STANCE_BALANCE_LIFT";
import { PHYSICAL_STANCE_HIP_RANGE } from "./PHYSICAL_STANCE_HIP_RANGE";
import type { PhysicalStanceLimbHip } from "./PhysicalStanceLimbHip";
import { preparePhysicalStanceLimbHip } from "./preparePhysicalStanceLimbHip";

export function preparePhysicalStanceHip(
  prepared: AutoMovieCorePhysicalStanceHip.IPrepareHipInput,
): (
  input: AutoMovieCorePhysicalStanceHip.IHipInput,
) => (
  direction: IAutoMovieVector3,
) => AutoMovieCorePhysicalStanceHip.IHipResult | undefined {
  const maximumSpread: number =
    PHYSICAL_STANCE_BALANCE_LIFT / PHYSICAL_STANCE_HIP_RANGE;
  const hips: readonly PhysicalStanceLimbHip[] = prepared.stance.map(
    (limb: IAutoMovieFootfallPattern.ILimb): PhysicalStanceLimbHip =>
      preparePhysicalStanceLimbHip(prepared.profile, limb),
  );
  const legs: string[] = prepared.limbs.flatMap(
    (limb: IAutoMovieFootfallPattern.ILimb): string[] => [
      ...limb.chain,
      ...(limb.contacts ?? []),
    ],
  );
  const trunk: readonly IPhysicalStanceHipTrunkPart[] = prepared.profile.segments.flatMap(
    (
      segment: IAutoMoviePhysicalSegment,
      index: number,
    ): IPhysicalStanceHipTrunkPart[] =>
      legs.includes(segment.bone)
        ? []
        : [
            {
              index,
              segment,
              root: !prepared.profile.joints.some(
                (joint) => joint.child === segment.bone,
              ),
            },
          ],
  );
  return (
    input: AutoMovieCorePhysicalStanceHip.IHipInput,
  ): ((
    direction: IAutoMovieVector3,
  ) => AutoMovieCorePhysicalStanceHip.IHipResult | undefined) => {
    const stance: IPhysicalStanceLimbHip[] = [];
    for (const limb of input.stance) {
      const held: IPhysicalStanceLimbHip | undefined = hips[limb]!(
        input.segments,
      );
      if (!held) return (): undefined => undefined;
      stance.push(held);
    }
    const mean: IAutoMovieVector3 = scale(
      stance.reduce(
        (
          sum: IAutoMovieVector3,
          h: IPhysicalStanceLimbHip,
        ): IAutoMovieVector3 =>
          add(sum, h.pivot),
        { x: 0, y: 0, z: 0 },
      ),
      1 / stance.length,
    );
    const parts: IPhysicalStanceHipTrunkMoment[] = [];
    let root: Pick<AutoMovieCoreXpbdBody, "rotation" | "angvel"> | undefined;
    for (const part of trunk) {
      const rigid:
        | Pick<AutoMovieCoreXpbdBody, "rotation" | "worldCom" | "angvel">
        | undefined = input.segments[part.index];
      if (!rigid) continue;
      if (part.root) root = rigid;
      parts.push({
        segment: part.segment,
        turned: inverse(
          multiply(rigid.rotation(), part.segment.inertiaRotation),
        ),
        arm: subtract(rigid.worldCom(), mean),
      });
    }
    const turning: IPhysicalStanceHipTrunkTurning | undefined = root && {
      lean: rotationVectorLog(
        multiply(
          root.rotation(),
          inverse(input.intended),
        ),
      ),
      rate: root.angvel(),
    };
    return (
      direction: IAutoMovieVector3,
    ): AutoMovieCorePhysicalStanceHip.IHipResult | undefined => {
      const size: number = Math.hypot(direction.x, direction.z);
      if (size <= 0 || stance.length === 0) return undefined;
      const n: IAutoMovieVector3 = {
        x: direction.x / size,
        y: 0,
        z: direction.z / size,
      };
      const axis: IAutoMovieVector3 = { x: n.z, y: 0, z: -n.x };
      const along: number[] = stance.map((h: IPhysicalStanceLimbHip): number =>
        dot(h.pivot, n),
      );
      if (Math.max(...along) - Math.min(...along) > maximumSpread)
        return undefined;
      const torque: number = stance.reduce(
        (sum: number, h: IPhysicalStanceLimbHip): number =>
          sum +
          h.axes.reduce(
            (total: number, entry: IPhysicalStanceLimbHipAxis): number =>
              total +
              entry.held *
                Math.abs(dot(entry.axis, axis)),
            0,
          ),
        0,
      );
      let inertia: number = 0;
      for (const { segment, turned, arm } of parts) {
        const local: IAutoMovieVector3 =
          rotateVector(turned, axis);
        const on: number = dot(arm, axis);
        inertia +=
          segment.inertia.x * local.x * local.x +
          segment.inertia.y * local.y * local.y +
          segment.inertia.z * local.z * local.z +
          segment.mass * (dot(arm, arm) - on * on);
      }
      if (!turning || torque <= 0 || inertia <= 0) return undefined;
      return {
        torque,
        inertia,
        angle: PHYSICAL_STANCE_HIP_RANGE - dot(turning.lean, axis),
        rate: dot(turning.rate, axis),
      };
    };
  };
}
