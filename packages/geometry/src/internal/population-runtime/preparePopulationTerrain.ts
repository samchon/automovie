import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { hasUniformGround } from "../population-formation/hasUniformGround";
import { prepareWorldGround } from "../world-surface-height/prepareWorldGround";
import type { sharePopulationGround } from "./sharePopulationGround";

/** Raise an owned position and take the lean normal from the same ground hit. */
export function preparePopulationTerrain(
  population: IAutoMoviePopulationPlacement,
  raise: boolean,
  orient: boolean,
  prepare: ReturnType<typeof sharePopulationGround> = prepareWorldGround,
): (point: IAutoMovieVector3, member: boolean) => IAutoMovieVector3 | null {
  const tilt: boolean = orient && (population.lean ?? 0) !== 0;
  if (!raise && !tilt) return () => null;
  const { ground, anchor } = population;
  if (ground === undefined || hasUniformGround(ground)) return () => null;
  const lean: boolean = tilt &&
    ground.some(({ height }) => height.kind !== "constant");
  if (!raise && !lean) return () => null;
  const under = prepare(ground);
  const { x, z } = anchor;
  const origin = raise ? under({ x, z }, lean) : null;
  const datum: number | null = origin?.height ?? null;
  let axis: IAutoMovieVector3 | null | undefined;
  if (datum === null && !lean) return () => null;
  return (point, member): IAutoMovieVector3 | null => {
    const away: boolean = point.x !== x || point.z !== z;
    if (raise && !away) {
      if (!member || !lean || origin === null) return null;
      if (axis === undefined) axis = origin.normal!();
      return axis;
    }
    if (member && lean) {
      const hit: IAutoMovieWorldGroundSample | null = under.sample(point);
      if (hit === null) return null;
      if (away && datum !== null) point.y += hit.height - datum;
      return hit.normal;
    }
    if (away && datum !== null) {
      const hit = under(point);
      if (hit !== null) point.y += hit.height - datum;
    }
    return null;
  };
}
