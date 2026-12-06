import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IEquineEncounterBar } from "./IEquineEncounterBar";
import type { IQuadrupedBar } from "./IQuadrupedBar";
import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";
import { findQuadrupedBarrel } from "./findQuadrupedBarrel";
import { lateralQuadrupedBarrel } from "./lateralQuadrupedBarrel";
import { readQuadrupedBar } from "./readQuadrupedBar";

/**
 * A bar part's ends and section in model space: the barrel's oval, or a round
 * bar's circle.
 */
export function barEquineEncounter<Id extends string, D extends string>(
  model: AutoMovieArchetype<Id, D>,
  id: string,
): IEquineEncounterBar {
  const barrel: IQuadrupedBarrelBar | undefined = findQuadrupedBarrel(
    model,
    id,
  );
  if (barrel !== undefined)
    return {
      from: barrel.from,
      to: barrel.to,
      section: barrel.section,
      lateral: lateralQuadrupedBarrel(barrel),
    };
  const part: IAutoMovieModelPart | undefined = model.parts.find(
    (each: IAutoMovieModelPart): boolean => each.id === id,
  );
  if (part === undefined || part.transform === null)
    throw new RangeError(`An encounter needs the placed ${id}`);
  const shape: IQuadrupedBar = readQuadrupedBar(part);
  return {
    from: shape.from,
    to: shape.to,
    section: { halfWidth: shape.radius, halfDepth: shape.radius },
    lateral: AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
  };
}
