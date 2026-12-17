import {
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3 as vector,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { ISockProbe } from "./ISockProbe";

/** Bind each of the body's native shin, foot and toe solids to its bone's slot. */
export function prepareProbes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): ISockProbe[] {
  return body.colliders.segments.flatMap((
    { bone, offset, rotation, shapes },
  ): ISockProbe[] => {
    if (
      bone !== `${side}LowerLeg` && bone !== `${side}Foot` && bone !== `${side}Toes`
    )
      return [];
    const local: IAutoMovieRigidTransform = { position: offset, rotation };
    const slot: number = bone === `${side}LowerLeg` ? 0 : bone === `${side}Foot` ? 1 : 2;
    const part: ISockProbe["part"] = slot === 0 ? "shin" : slot === 1 ? "foot" : "toe";
    return shapes.map((shape): ISockProbe => ({
      part,
      bone: bone as AutoMovieHumanoidBone,
      id: shape.id,
      slot,
      local,
      geometry: AutoMovieCorePhysics.prepareShapeContact(shape),
      placeSolid: AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape),
      interior: AutoMovieCoreRigidTransform.preparePoint(shape.transform)(
        shape.kind === "hull" ? vector.mean(shape.points) : ORIGIN.position,
      ),
    }));
  });
}
