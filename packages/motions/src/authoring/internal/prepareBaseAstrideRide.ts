import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_PERFORMANCE_PROP_MATERIAL,
} from "../../internal/material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type {
  IHumanPerformancePropMaterialReader,
} from "../../internal/material-contact/site/IHumanPerformancePropMaterialReader";

/**
 * Carry one seated pose whose soles already meet pegs on its seat's prop.
 *
 * The seat and rests are fixed offsets on one carrier, as in Drake
 * FixedOffsetFrame (a09e1934c7ef, BSD-3-Clause). A single rigid transform
 * preserves the admitted sole gaps, opposed normals and thigh placement.
 */
export function prepareBaseAstrideRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
  feet: IAutoMovieMotionHumanBase.IFeet,
  entered: (carried: prepareBaseAstrideRide.ICarriedEntry) => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  if (context.entry.base.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: context.entry.base.kind,
      reason: "the pegs carry an already seated astride entry",
      fix: "mount the seat and set both feet on its pegs before riding",
    });
  if ((props.share ?? 0) !== 0 || (props.attitude ?? 0) !== 0 || props.average === true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "feet", value: feet,
      reason: "the seat, thighs and both pegs need one rigid carry frame",
      fix: "use zero lean and zero attitude compensation without averaging",
    });

  const subject: string | undefined = props.site.entity;
  if (subject === undefined || subject === context.subject)
    throw noRigidSite("site", props.site);
  const reader: IHumanPerformancePropMaterialReader = context.prop(subject);
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  const material: IHumanPerformancePropMaterialReader[typeof HUMAN_PERFORMANCE_PROP_MATERIAL] =
    reader[HUMAN_PERFORMANCE_PROP_MATERIAL];
  if (prop.point !== undefined || prop.poseAt !== undefined || prop.articulate !== undefined ||
      (reader.prepareSite !== undefined &&
        !(material?.fixed === true && reader.prepareSite === material.prepareSite)))
    throw noRigidSite("site", props.site);

  const frame: IAutoMovieRigidTransform = reader.frame(context.offset);
  const position: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const { soleLeft, soleRight } = context.body.surfaces.sockets;
  const bones: IAutoMovieResolvedBones = context.body.poseResolution
    .prepareBones([soleLeft.bone, soleRight.bone]).map(context.entry.pose);
  const site: ISite = rigidSite(props.site, "site");
  return entered({
    opening: AutoMovieEngineRigidTransform.prepareCompose(frame)(site.local),
    input: { name: "ride.astride", target: props.site },
    contacts: [
      contact("seat", "seat", props.site),
      contact("leftUpperLeg", "bear", props.site),
      contact("rightUpperLeg", "bear", props.site),
      plant("left", soleLeft),
      plant("right", soleRight),
    ],
  });

  function rigidSite(target: IAutoMovieMotionFrameTargetSite, axis: string): ISite {
    if (target.entity !== subject) throw noRigidSite(axis, target);
    const affordance: IAutoMovieAffordance | undefined = prop.affordances?.find(
      ({ id }): boolean => id === target.site,
    );
    if (affordance !== undefined)
      return {
        local: { position: affordance.frame.translation, rotation: affordance.frame.rotation },
        normal: AutoMovieEngineQuaternion.rotateVector(affordance.frame.rotation, UP),
      };
    const point: IAutoMovieMotionHumanProp.IPointsEntry | undefined = prop.points[target.site];
    if (point === undefined) throw noRigidSite(axis, target);
    return {
      local: {
        position: point.point,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      normal: point.normal,
    };
  }

  function plant(
    side: AutoMovieHumanSide,
    sole: IAutoMovieHumanoidSurfaces.IFrame,
  ): IAutoMovieMotionHumanPreparedContact {
    const target: IAutoMovieMotionFrameTargetSite = feet[side];
    const axis: string = `feet.${side}`;
    const peg: ISite = rigidSite(target, axis);
    const actual = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(sole)(
      bones[AutoMovieEngineBoneIndex[sole.bone]]!,
    );
    const gap: number = AutoMovieEngineVector3.distance(
      actual.point,
      position(peg.local.position),
    );
    if (gap > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis, value: gap,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
        reason: `the displayed ${side} sole is away from its rigid peg at entry`,
        fix: "place the sole at the peg while keeping the astride seat before this ride",
      });
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      peg.normal,
    );
    const opposition: number = -AutoMovieEngineVector3.dot(
      actual.normal,
      normal,
    );
    if (opposition < MIN_OPPOSITION)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis, value: Math.acos(Math.max(-1, opposition)) * 180 / Math.PI,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
        reason: `the displayed ${side} sole does not face its peg's surface at entry`,
        fix: "align the sole with the peg surface before this ride",
      });
    return {
      ...contact(`${side}Foot`, "plant", target),
      socket: { type: "point", point: sole.point },
    };
  }

  function contact(
    part: IAutoMovieMotionHumanPreparedContact["part"],
    kind: IAutoMovieMotionHumanPreparedContact["kind"],
    target: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanPreparedContact {
    return {
      part,
      kind,
      start: 0,
      end: 1,
      support: {
        kind: "prop",
        subject: subject!,
        point: target.site,
        carries: false,
      },
    };
  }
}

export namespace prepareBaseAstrideRide {
  /** The carried constant pose's source and its admitted windows. */
  export interface ICarriedEntry {
    opening: IAutoMovieRigidTransform;
    input: IAutoMovieMotionHumanPreparedInput;
    contacts: readonly IAutoMovieMotionHumanPreparedContact[];
  }
}

/** A local material site and its outward surface normal. */
interface ISite {
  local: IAutoMovieRigidTransform;
  normal: IAutoMovieVector3;
}

function noRigidSite(axis: string, target: IAutoMovieMotionFrameTargetSite): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value: target,
    reason: "the named contact is not a fixed site on the seat's rigid prop",
    fix: "name the seat and both rigid pegs on the same nonarticulating prop",
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const MIN_OPPOSITION: number = Math.cos(
  AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
