import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IGirdleLaw } from "./IGirdleLaw";
import { armBall } from "./armBall";
import { clinicalDirection } from "./clinicalDirection";
import { girdleRows } from "./girdleRows";

/**
 * The turns of the girdle of a shoulder: as far as the raised arm takes it along, and beside that a
 * rise, a fall and a way ahead and back of its own.
 *
 * `abductionFollows` goes with the arm, `abduction` is the free raise about the same axis, and
 * `flexion` goes ahead. Both free ones rest at 0, so a figure that states none of them stands as
 * the raised arm alone has it. Directions are those of the figure, whose links stand along its
 * left, up and forward.
 *
 * A girdle that rises less than the arm would take it goes along only so far, and one that cannot
 * rise lets the arm rise alone.
 *
 * @param follow The law of the girdle, settled for the body.
 * @param limits The ranges of the girdle of this body.
 */
export function girdleLaw(
  follow: IHumanJointFollow,
  side: "left" | "right",
  limits: IHumanJointLimits,
): IGirdleLaw {
  const { bone: id, axis } = follow;
  const led: string = `${axis}Follows`;
  const directionOf = (name: ClinicalAxis): IAutoMovieVector3 =>
    clinicalDirection(id, name, HUMANOID_JOINT_AXES[id] ?? DEFAULT_JOINT_AXES);
  // The arm takes the girdle along within the whole range of the joint.
  const [raise, ahead] = [rangeOf(limits[axis]!), rangeOf(limits.flexion!)];
  const rows: readonly IAutoMovieRigCouplingSwing.IRow[] = girdleRows(follow).map(
    ({ angle, follower }) => ({
      // Beyond its end the arm goes on alone, so the angle beside the girdle grows by the rest.
      angle: angle + Math.max(0, follower - raise.most),
      follower: Math.min(follower, raise.most),
    }),
  );
  /** The way that the arm takes it. */
  const taken: IAutoMovieRigRange = {
    least: Math.min(...rows.map(({ follower }) => follower)),
    most: Math.max(...rows.map(({ follower }) => follower)),
  };
  return {
    axes: [
      { id: led, motion: "turn", range: taken, rest: 0, direction: directionOf(axis) },
      {
        id: axis,
        motion: "turn",
        // Alone it may take back what the arm has raised. The sum of both holds the whole.
        range: { least: raise.least - taken.most, most: raise.most - taken.least },
        rest: 0,
        direction: directionOf(axis),
      },
      { id: "flexion", motion: "turn", range: ahead, rest: 0, direction: directionOf("flexion") },
    ],
    coupling: {
      type: "swing",
      id: `${id}.follows`,
      ball: `${side}UpperArm`,
      follower: { of: id, axis: led },
      rows,
      from: AutoMovieGeometryVector3.normalize(AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(armBall(side).rotation), follow.from)),
    },
    whole: {
      type: "sum",
      id: `${id}.raise`,
      terms: [
        { coordinate: { of: id, axis: led }, factor: 1 },
        { coordinate: { of: id, axis }, factor: 1 },
      ],
      range: raise,
    },
  };
}

function rangeOf({ min, max }: IHumanAngleRange): IAutoMovieRigRange {
  return { least: min, most: max };
}
