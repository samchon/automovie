import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";

type Load = Pick<IBearingQuestion, "force" | "twist" | "height">;

/** Prepare the bearings of fixed contacts, leaving each force its own search. */
export function prepareRoundSupport(
  contacts: IBearingQuestion["contacts"],
  tolerance: number,
  witnesses: boolean,
): (load: Load) => ILoadRegion {
  const owners: number[] = [];
  const read = Balance.prepareSupportRegion({
    contacts: contacts.flatMap(({ corners, normal, friction, pull }, index) =>
      corners.map((point) => {
        if (witnesses) owners.push(index);
        return {
          point,
          normal: normal ?? { x: 0, y: 1, z: 0 },
          friction: normal && friction !== null ? friction : Infinity,
          pull: normal ? (pull ?? 0) : Infinity,
        };
      }),
    ),
    tolerance,
  });
  return ({ force, twist, height }: Load): ILoadRegion => {
    const region: ReturnType<typeof read> = read(force, twist);
    if (!region.success) return { bears: false, sides: [], corners: [] };
    const least: number = witnesses ? LOADED * V.length(force) : 0;
    return {
      bears: true,
      sides: region.edges.map(({ normal, offset }) => ({
        x: normal.x,
        z: normal.z,
        most: offset - normal.y * height,
      })),
      corners: region.corners.map(({ point, forces }) => {
        const rise: number = (height - point.y) / force.y;
        const loads: readonly Vector[] | null = witnesses ? forces() : null;
        return {
          x: point.x + rise * force.x,
          z: point.z + rise * force.z,
          bearers: loads === null ? [] : contacts.flatMap((_, index) =>
            loads.some(
              (load, corner) => owners[corner] === index && V.length(load) > least,
            )
              ? [index]
              : [],
          ),
        };
      }),
    };
  };
}

/** Share of the whole force below which a contact counts as unloaded, as the search rounds. */
const LOADED: number = 1e-9;
