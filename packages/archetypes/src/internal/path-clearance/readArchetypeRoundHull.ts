import { AutoMovieCorePhysicalHullFaces } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ARCHETYPE_SHAPES_SIDES } from "./ARCHETYPE_SHAPES_SIDES";
import type { IArchetypeCylinderRim } from "./IArchetypeCylinderRim";
import type { IArchetypeRoundHull } from "./IArchetypeRoundHull";

/**
 * Reuse identical ordered rims within one rest preparation. Both rim reads
 * matter for accessor-backed dimensions. Leave degenerate inputs on the
 * direct path so signed zero and non-finite arithmetic never alias.
 */
export function readArchetypeRoundHull(
  radius: number,
  top: number,
  lowerRadius: number | null,
  bottom: number,
  pool?: Map<string, IArchetypeRoundHull>,
  rim?: IArchetypeCylinderRim,
): IArchetypeRoundHull {
  const key: string | undefined =
    (pool !== undefined || rim !== undefined) &&
    top > 0 &&
    Number.isFinite(top) &&
    bottom === -top &&
    radius > 0 &&
    Number.isFinite(radius) &&
    (lowerRadius === null || lowerRadius === radius)
      ? `${lowerRadius === null ? "cone" : "cylinder"}:${radius}:${top}`
      : undefined;
  // A replacement can carry the same id. Never let it overwrite the
  // admitted rim or expose the private support planes to a public model.
  const retained: IArchetypeCylinderRim | undefined =
    key !== undefined && lowerRadius !== null && rim?.radius === radius && rim.height / 2 === top
      ? rim
      : undefined;
  const prior: IArchetypeRoundHull | undefined = retained !== undefined
    ? retained.prepared
    : key === undefined
      ? undefined
      : pool?.get(key);
  if (prior !== undefined)
    return {
      points: prior.points,
      hull: AutoMovieCorePhysicalHullFaces.copyHull(prior.hull),
    };
  const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    lowerRadius === null
      ? ARCHETYPE_SHAPES_SIDES + 1
      : 2 * ARCHETYPE_SHAPES_SIDES,
  );
  for (let k: number = 0; k < ARCHETYPE_SHAPES_SIDES; ++k) {
    const angle: number = (2 * Math.PI * k) / ARCHETYPE_SHAPES_SIDES;
    const x: number = Math.cos(angle);
    const z: number = Math.sin(angle);
    points[k] = { x: radius * x, y: top, z: radius * z };
    if (lowerRadius !== null)
      points[k +
        ARCHETYPE_SHAPES_SIDES] =
        { x: lowerRadius * x, y: bottom, z: lowerRadius * z };
  }
  if (lowerRadius === null)
    points[ARCHETYPE_SHAPES_SIDES] = { x: 0, y: bottom, z: 0 };
  const result: IArchetypeRoundHull = {
    points,
    hull: AutoMovieCorePhysicalHullFaces.build(
      points.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
      ),
    ),
  };
  if (retained !== undefined) {
    retained.prepared = result;
    return {
      points,
      hull: AutoMovieCorePhysicalHullFaces.copyHull(result.hull),
    };
  }
  if (key !== undefined) pool?.set(key, result);
  return result;
}
