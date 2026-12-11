import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const faceCosine: number = Math.cos(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);

/** Resolve the placed face of a pad or the wall of a round handle. */
export function handPalmSupport(
  context: IAutoMovieMotionHumanActionContext,
  { target, normal }: IAutoMovieMotionHumanHand.IPalmSupport,
): IAutoMovieMotionHumanHand.IPalmSupportFace {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.entity);
  const site: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    ({ id }): boolean => id === target.site,
  );
  if (site === undefined) refuse("the prop declares no such material site");
  const placed: IAutoMovieRigidTransform =
    reader.prepareSite?.(target.site)(context.offset) ??
    AutoMovieEngineRigidTransform.prepareCompose(reader.frame(context.offset))({
      position: site.frame.translation,
      rotation: site.frame.rotation,
    });
  const outward: IAutoMovieVector3 = AutoMovieEngineRigidTransform
    .prepareLocalDirection(placed)(AutoMovieEngineVector3.normalize(normal));
  if (site.kind === "surface") {
    const width: number = Math.min(site.width ?? 0, site.depth ?? 0);
    if (!Number.isFinite(width) || width <= 0)
      refuse("the face has no positive material width and depth");
    if (!(outward.y >= faceCosine))
      refuse("the face's outward normal does not oppose the pressure");
    return { target, width };
  }
  if (
    (site.kind !== "handle" && site.kind !== "bar") ||
    site.symmetry !== "round"
  )
    refuse("the site declares no flat surface or round handle wall");
  const radius: number =
    site.aperture !== undefined
      ? site.aperture / 2
      : site.kind === "bar"
        ? (site.radius ?? 0)
        : 0;
  if (!Number.isFinite(radius) || radius <= 0)
    refuse("the round site has no positive authored cross-section");
  const radial: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: 0,
    y: outward.y,
    z: outward.z,
  });
  if (!(AutoMovieEngineVector3.dot(radial, outward) >= faceCosine))
    refuse("the round wall cannot oppose pressure along the handle axis");
  return {
    target: {
      type: "offset",
      of: target,
      transform: {
        position: AutoMovieEngineVector3.scale(radial, radius),
        rotation: turn((Math.atan2(radial.z, radial.y) * 180) / Math.PI),
      },
    },
    width: Math.min(2 * radius, site.length ?? Infinity),
  };

  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target",
      value: target,
      reason,
      fix: "name a sized material face or round handle facing the pressure",
    });
  }
}
