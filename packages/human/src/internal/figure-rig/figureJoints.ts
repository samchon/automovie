import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigStrength,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import { HUMAN_JOINT_MOTIONS } from "../joint/read-human-joint-strength/HUMAN_JOINT_MOTIONS";
import { isHumanLegMotion } from "../joint/read-human-joint-strength/isHumanLegMotion";
import { readHumanJointStrength } from "../joint/read-human-joint-strength/readHumanJointStrength";
import { readHumanLegStrength } from "../joint/read-human-joint-strength/readHumanLegStrength";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IFigureGirdle } from "./IFigureGirdle";
import type { IHumanFigure } from "./IHumanFigure";
import type { PreparedFigureTurns } from "./PreparedFigureTurns";
import { clinicalAxes } from "./clinicalAxes";
import { clinicalDirection } from "./clinicalDirection";
import { clinicalOrder } from "./clinicalOrder";
import { restTurn } from "./restTurn";
import { shoulderBall } from "./shoulderBall";
import { mirrorShoulderBorder } from "./mirrorShoulderBorder";
import { shoulderBorder } from "./shoulderBorder";

/**
 * Join each rigid part to its parent, with clinical angles as coordinates.
 *
 * A coordinate has the value that the clinic reads and rests at 0, so the figure stands
 * upright with hanging arms. An axis turns the way its clinical value rises. The order of
 * the axes is that of the shared skeleton, and an axis without a range is left out. A
 * digit turns about its own axes, which follow the way its bones point. A turn that comes with a
 * bend stands before the free one about the same axis, and its id ends in `Follows`.
 *
 * The shoulder alone is a ball. Its middle axis passes 90 degrees when an arm is raised
 * forward, and there three turns in a row lose a direction. It hangs on its girdle, whose
 * joint stands before it, and on the parent of the girdle where there is none.
 */
export function figureJoints(
  { solids, person, axes: own, limits: ranges }: Pick<IHumanFigure, "solids" | "person" | "axes" | "limits">,
  girdles: readonly IFigureGirdle[],
  prepared?: PreparedFigureTurns,
  readBorder: typeof shoulderBorder = shoulderBorder,
): readonly IAutoMovieRigJoint[] {
  const origins: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    solids.map(({ carrier }) => [carrier.bone, carrier.origin]),
  );
  // When both shoulder girdles are mirror-symmetric, compute the left border once
  // and reflect it to the right instead of running the spherical sweep twice.
  let computedLeft: { readonly girdle: IFigureGirdle | null; readonly border: IAutoMovieRigJointBall.IBorder } | undefined;
  return solids.flatMap(
    ({ carrier: { bone, parent, origin } }): readonly IAutoMovieRigJoint[] => {
      if (parent === null) return [];
      const position: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        origin,
        origins.get(parent)!,
      );
      const limits: IHumanJointLimits | undefined = ranges[bone];
      if (limits === undefined)
        throw new Error(`The table of ranges has no row for ${bone}.`);
      const jointRecord = HUMAN_JOINT_TABLE.get(bone);
      if (jointRecord?.part === "UpperArm" && jointRecord.side !== null) {
        const side: "left" | "right" = jointRecord.side;
        const girdle: IFigureGirdle | null = girdles.find(({ carries }) => carries === bone) ?? null;
        return [
          ...(girdle ? [girdle.joint] : []),
          {
            id: bone,
            parent: girdle?.link.id ?? parent,
            child: bone,
            frame: {
              position: girdle
                ? AutoMovieGeometryVector3.subtract(
                    position,
                    girdle.joint.frame.position,
                  )
                : position,
              rotation: restTurn(bone),
            },
            motion: shoulder(side, limits, girdle),
          },
        ];
      }
      return [
        {
          id: bone,
          parent,
          child: bone,
          frame: { position, rotation: restTurn(bone) },
          motion: { type: "axes", axes: axes(bone, limits) },
        },
      ];
    },
  );

  function axes(
    bone: string,
    limits: IHumanJointLimits,
  ): readonly IAutoMovieRigAxis[] {
    const basis: IHumanJointAxes = own.get(bone) ??
      HUMANOID_JOINT_AXES[bone] ??
      DEFAULT_JOINT_AXES;
    const order: readonly ClinicalAxis[] = clinicalOrder(basis);
    return clinicalAxes({
      bone, limits, order, prepared,
      directionOf: (name) => clinicalDirection(bone, name, basis),
      restOf: () => 0,
    }).map((axis): IAutoMovieRigAxis => {
      const name: ClinicalAxis | undefined = order.find((one) => one === axis.id);
      return name ? { ...axis, ...strength(bone, name, 1) } : axis;
    });
  }

  /** The ball about the hanging arm, with the strength of the person. */
  function shoulder(
    side: "left" | "right",
    limits: IHumanJointLimits,
    girdle: IFigureGirdle | null,
  ): IAutoMovieRigJointBall {
    const bone = `${side}UpperArm` as const;
    const way: 1 | -1 = side === "left" ? -1 : 1;
    let border: IAutoMovieRigJointBall.IBorder;
    if (side === "left") {
      border = readBorder("left", girdle);
      computedLeft = { girdle, border };
    } else if (computedLeft !== undefined && mirroredGirdles(computedLeft.girdle, girdle))
      border = mirrorShoulderBorder(computedLeft.border);
    else border = readBorder("right", girdle);
    const ball: IAutoMovieRigJointBall = shoulderBall(side, limits, girdle, border);
    return {
      ...ball,
      x: { ...ball.x, ...strength(bone, "flexion", 1) },
      y: { ...ball.y, ...strength(bone, "abduction", way) },
      twist: { ...ball.twist, ...strength(bone, "twist", way) },
    };
  }

  /**
   * What was measured of the person's strength. Without a measurement it stays unknown.
   *
   * Hip, knee and ankle bend by tables over angle and speed. Each other torque is one
   * number, because no study of it was found that changed both.
   */
  function strength(
    bone: string,
    name: ClinicalAxis,
    way: number,
  ): Pick<IAutoMovieRigFreedom, "strength"> {
    if (person === null) return {};
    const motions = HUMAN_JOINT_MOTIONS[bone]?.[name];
    if (!motions) return {};
    const [up, down] = motions;
    let raising: IAutoMovieRigStrength.IDirection;
    let lowering: IAutoMovieRigStrength.IDirection;
    if (isHumanLegMotion(up) && isHumanLegMotion(down)) {
      // The measured tables already give the peak in each direction.
      raising = readHumanLegStrength(person, up);
      lowering = readHumanLegStrength(person, down);
    } else {
      const single = readHumanJointStrength(person, bone, name)!;
      raising = isHumanLegMotion(up) ? readHumanLegStrength(person, up) : { most: single.toMaximum };
      lowering = isHumanLegMotion(down) ? readHumanLegStrength(person, down) : { most: single.toMinimum };
    }
    return {
      strength: way > 0 ? { raising, lowering } : { raising: lowering, lowering: raising },
    };
  }
}

/** Whether two shoulder girdles are mirror images across the sagittal plane (`x -> -x`). */
function mirroredGirdles(
  left: IFigureGirdle | null,
  right: IFigureGirdle | null,
): boolean {
  if (left === null && right === null) return true;
  if (left === null || right === null) return false;
  const a: IAutoMovieVector3 | undefined = left.axes[0]?.direction;
  const b: IAutoMovieVector3 | undefined = right.axes[0]?.direction;
  if (!a || !b) return false;
  // A rotation axis is a pseudovector under x -> -x: (x, y, z) -> (x, -y, -z).
  if (
    Math.abs(a.x - b.x) > 1e-9 ||
    Math.abs(a.y + b.y) > 1e-9 ||
    Math.abs(a.z + b.z) > 1e-9
  )
    return false;
  const fromL: IAutoMovieVector3 = left.coupling.from;
  const fromR: IAutoMovieVector3 = right.coupling.from;
  // A unit direction is a true vector under x -> -x: (x, y, z) -> (-x, y, z).
  if (
    Math.abs(fromL.x + fromR.x) > 1e-9 ||
    Math.abs(fromL.y - fromR.y) > 1e-9 ||
    Math.abs(fromL.z - fromR.z) > 1e-9
  )
    return false;
  const rowsL = left.coupling.rows;
  const rowsR = right.coupling.rows;
  return rowsL.length === rowsR.length && rowsL.every((row, i) =>
    Math.abs(row.angle - rowsR[i]!.angle) <= 1e-9 &&
    Math.abs(row.follower - rowsR[i]!.follower) <= 1e-9);
}
