import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieFlexedCeiling,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigRangeBy,
  IAutoMovieRigStrength,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import { readHumanJointStrength } from "../joint/read-human-joint-strength/readHumanJointStrength";
import { readHumanLegStrength } from "../joint/read-human-joint-strength/readHumanLegStrength";
import type { IFigureGirdle } from "./IFigureGirdle";
import type { IFigureTurn } from "./IFigureTurn";
import type { IHumanFigure } from "./IHumanFigure";
import { armBall } from "./armBall";
import { clinicalDirection } from "./clinicalDirection";
import { coneRows } from "./coneRows";
import { figureTurn } from "./figureTurn";
import { shoulderBorder } from "./shoulderBorder";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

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
  { solids, person, axes: own }: Pick<IHumanFigure, "solids" | "person" | "axes">,
  girdles: readonly IFigureGirdle[],
): readonly IAutoMovieRigJoint[] {
  const origins: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    solids.map(({ carrier }) => [carrier.bone, carrier.origin]),
  );
  return solids.flatMap(
    ({ carrier: { bone, parent, origin } }): readonly IAutoMovieRigJoint[] => {
      if (parent === null) return [];
      const position: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        origin,
        origins.get(parent)!,
      );
      const limits: IAutoMovieJointConstraint | undefined = AutoMovieHumanDefaultHumanoidRom[bone];
      if (limits === undefined)
        throw new Error(`The table of ranges has no row for ${bone}.`);
      if (bone === "leftUpperArm" || bone === "rightUpperArm") {
        const side = bone === "leftUpperArm" ? "left" : "right";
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
              rotation: armBall(side).rotation,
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
          frame: { position, rotation: AutoMovieGeometryQuaternion.identity() },
          motion: { type: "axes", axes: axes(bone, limits) },
        },
      ];
    },
  );

  function axes(
    bone: AutoMovieHumanoidBone,
    limits: IAutoMovieJointConstraint,
  ): readonly IAutoMovieRigAxis[] {
    const basis: IAutoMovieJointAxes = own.get(bone) ??
      AutoMovieHumanoidJointAxes[bone] ??
      AutoMovieGeometryDefaultJointAxes;
    return orderOf(basis).flatMap((name): readonly IAutoMovieRigAxis[] => {
      const range: IAutoMovieAngleRange | null = limits[name];
      if (range === null) return [];
      const flexed: IAutoMovieFlexedCeiling | null | undefined =
        name === "abduction" ? limits.abductionFlexed : name === "twist" ? limits.twistFlexed : null;
      const turn: IFigureTurn | null = figureTurn(bone, name, limits);
      const direction: IAutoMovieVector3 = clinicalDirection(bone, name, basis);
      const rows: readonly IAutoMovieRigRangeBy.IRow[] | null = turn
        ? turn.rows
        : name === "abduction"
          ? coneRows(limits)
          : flexed
            ? [
                { at: 0, least: range.min, most: range.max },
                { at: flexed.flexion, least: flexed.min ?? range.min, most: flexed.max },
              ]
            : null;
      const freedom: IAutoMovieRigFreedom = {
        range: {
          least: Math.min(range.min, ...(rows ?? []).map(({ least }) => least)),
          most: Math.max(range.max, ...(rows ?? []).map(({ most }) => most)),
        },
        rest: 0,
        ...(rows ? { rangeBy: { coordinate: turn?.coupling.leader ?? { of: bone, axis: "flexion" }, rows } } : {}),
        ...strength(bone, name, 1),
      };
      return [
        ...(turn ? [{ id: turn.id, motion: "turn", direction, range: turn.range, rest: 0 } as const] : []),
        { id: name, motion: "turn", direction, ...freedom },
      ];
    });
  }

  /**
   * The ball about the hanging arm.
   *
   * The measured border alone holds the directions of the arm, so the ranges of `x` and `y`
   * only span every swing that a ball has.
   */
  function shoulder(
    side: "left" | "right",
    limits: IAutoMovieJointConstraint,
    girdle: IFigureGirdle | null,
  ): IAutoMovieRigJointBall {
    const bone = `${side}UpperArm` as const;
    const { axis, side: across } = armBall(side);
    // `y` and `twist` rise with the clinical value on the right and against it on the left.
    const way: 1 | -1 = side === "left" ? -1 : 1;
    const { min, max } = limits.twist!;
    return {
      type: "ball",
      axis,
      side: across,
      x: {
        range: { least: -180, most: 180 },
        rest: 0,
        ...strength(bone, "flexion", 1),
      },
      y: {
        range: { least: -180, most: 180 },
        rest: 0,
        ...strength(bone, "abduction", way),
      },
      twist: {
        range: way > 0
          ? { least: min, most: max }
          : { least: 0 - max, most: 0 - min },
        rest: 0,
        ...strength(bone, "twist", way),
      },
      border: shoulderBorder(side, girdle),
    };
  }

  /**
   * What was measured of the person's strength. Without a measurement it stays unknown.
   *
   * Hip, knee and ankle bend by tables over angle and speed. Each other torque is one
   * number, because no study of it was found that changed both.
   */
  function strength(
    bone: AutoMovieHumanoidBone,
    name: AutoMovieClinicalAxis,
    way: number,
  ): Pick<IAutoMovieRigFreedom, "strength"> {
    if (person === null) return {};
    const motions = name === "flexion"
      ? LEG_MOTIONS[bone.replace(/^(left|right)/u, "")]
      : undefined;
    const single = readHumanJointStrength(person, bone, name);
    if (motions === undefined && single === undefined) return {};
    const [toMaximum, toMinimum]: readonly IAutoMovieRigStrength.IDirection[] = motions
      ? motions.map((motion) => readHumanLegStrength(person, motion))
      : [{ most: single!.toMaximum }, { most: single!.toMinimum }];
    return {
      strength: way > 0
        ? { raising: toMaximum!, lowering: toMinimum! }
        : { raising: toMinimum!, lowering: toMaximum! },
    };
  }
}

/** The motions toward the clinical maximum and minimum of a bone's flexion. */
const LEG_MOTIONS: Readonly<Record<string, readonly [Parameters<typeof readHumanLegStrength>[1], Parameters<typeof readHumanLegStrength>[1]]>> = {
  UpperLeg: ["hipFlexion", "hipExtension"],
  LowerLeg: ["kneeFlexion", "kneeExtension"],
  Foot: ["ankleDorsiflexion", "anklePlantarflexion"],
};

/** The axes of the shared skeleton from the parent to the child. */
function orderOf(
  { rotationOrder, twistPlacement }: IAutoMovieJointAxes,
): readonly AutoMovieClinicalAxis[] {
  if (rotationOrder === "flexion-abduction-twist")
    return ["flexion", "abduction", "twist"];
  return twistPlacement === "distal"
    ? ["abduction", "flexion", "twist"]
    : ["twist", "abduction", "flexion"];
}
