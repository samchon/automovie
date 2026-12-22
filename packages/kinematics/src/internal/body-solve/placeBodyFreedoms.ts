import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieQuaternion as Rotation, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { BodyChoices } from "./BodyChoices";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyScrew } from "./IBodyScrew";

/**
 * The frame that a hold asks for at some choices, and how each motion moves it.
 * A freedom for which nothing was chosen stays at its reference.
 */
export function placeBodyFreedoms(choices: BodyChoices, wanted: Frame, free: readonly IBodyFreedom[]):
{ readonly frame: Frame; readonly screws: readonly IBodyScrew[] } {
  let position: Vector = wanted.position, rotation: Rotation = wanted.rotation;
  const moves = free.flatMap(({ id, share, motions }) => motions.map(({ type, axis, point, least, most }, motion) => {
    const unit: number = (most - least) / 2 * share * (type === "turn" ? Q.DEG2RAD : 1);
    const amount: number = (choices.get(id)?.[motion] ?? 0) * unit;
    const along: Vector = Q.rotateVector(rotation, axis);
    const about: Vector = V.add(position, Q.rotateVector(rotation, point));
    if (type === "slide") position = V.addScaled(position, along, amount);
    else {
      const turn: Rotation = Q.fromAxisAngleVector(V.scale(along, amount));
      position = V.add(about, Q.rotateVector(turn, V.subtract(position, about)));
      rotation = Q.multiply(turn, rotation);
    }
    return { id, motion, type, unit, along, about };
  }));
  // Later motions are given in the frame that an earlier one moves, so each carries the final frame along.
  const screws: IBodyScrew[] = moves.map(({ id, motion, type, unit, along, about }) => ({ id, motion,
    turn: type === "turn" ? V.scale(along, unit) : { x: 0, y: 0, z: 0 },
    travel: V.scale(type === "turn" ? V.cross(along, V.subtract(position, about)) : along, unit) }));
  return { frame: { position, rotation }, screws };
}
