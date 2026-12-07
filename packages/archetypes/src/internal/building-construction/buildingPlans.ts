import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import type { IBuildingPlansPlan } from "./IBuildingPlansPlan";
import type { IBuildingPlansRegion } from "./IBuildingPlansRegion";
import type { IBuildingPlansRoom } from "./IBuildingPlansRoom";
import type { IBuildingPlansStair } from "./IBuildingPlansStair";
import { admitBuildingId } from "./admitBuildingId";
import { buildingInteriorsMeet } from "./buildingInteriorsMeet";
import { buildingWalkable } from "./buildingWalkable";
import { draftBuildingRegion } from "./draftBuildingRegion";
import { positiveBuildingMetres } from "./positiveBuildingMetres";
import { prepareBuildingStair } from "./prepareBuildingStair";

/**
 * Admit room footprints and storey elevations into a reusable local plan.
 *
 * Positive-area overlap excludes rooms at the same level. Edge and vertex
 * contact remain available to the shared wall construction.
 *
 * @param props Building-local authoring input, in metres.
 * @returns The normalized local plan.
 * @throws {Error} Naming an invalid level, room or opening.
 */
export function buildingPlans(
  props: AutoMovieArchetypeEnvironment.IBuildingProps,
): IBuildingPlansPlan {
  const color: string = props.color ?? "#c1b7a5";
  if (props.type === "exterior")
    return {
      kind: "facade",
      region: draftBuildingRegion(props.footprint, "facade.footprint"),
      height: positiveBuildingMetres(props.height, "facade.height"),
      color,
    };

  const wall: number = positiveBuildingMetres(
    props.wallThickness ?? 0.15,
    "wallThickness",
  );
  const slab: number = positiveBuildingMetres(
    props.slabThickness ?? 0.18,
    "slabThickness",
  );
  const levels: IBuildingPlansLevel[] = [];
  const ids: Set<string> = new Set();
  if (props.levels.length === 0) throw new Error("building.levels is empty");
  for (const level of props.levels) {
    admitBuildingId(level.id, ids, "building.levels");
    const path: string = `level "${level.id}"`;
    const previous: IBuildingPlansLevel | undefined = levels.at(-1);
    // Every storey owns a floor slab below it and a ceiling slab above it.
    const minimum: number =
      previous === undefined
        ? 0
        : previous.elevation + previous.height + 2 * slab;
    const elevation: number = level.elevation ?? minimum;
    const height: number = positiveBuildingMetres(
      level.height ?? 2.8,
      `${path}.height`,
    );
    if (previous !== undefined && elevation < minimum)
      throw new Error(
        `${path}.elevation must clear the previous storey and both slabs`,
      );
    const names: Set<string> = new Set();
    const rooms: IBuildingPlansRoom[] = [];
    for (const [id, footprint] of Object.entries(level.rooms)) {
      admitBuildingId(id, names, `${path}.rooms`);
      const region: IBuildingPlansRegion = draftBuildingRegion(
        footprint,
        `${path}.rooms.${id}`,
      );
      for (const other of rooms)
        if (buildingInteriorsMeet(region, other.region))
          throw new Error(
            `${path}: rooms "${other.id}" and "${id}" have overlapping interiors`,
          );
      rooms.push({ id, region, support: region });
    }
    if (rooms.length === 0) throw new Error(`${path}.rooms is empty`);
    const openings: AutoMovieArchetypeEnvironment.IBuildingOpening[] =
      structuredClone([...(level.openings ?? [])]);
    for (const opening of openings) {
      admitBuildingId(opening.id, names, `${path}.openings`);
      const { from, to } = opening.between;
      if (
        from === to ||
        !rooms.some((room: IBuildingPlansRoom): boolean => room.id === from) ||
        (to !== null &&
          !rooms.some((room: IBuildingPlansRoom): boolean => room.id === to))
      )
        throw new Error(
          `${path}.openings.${opening.id} names an invalid room pair`,
        );
    }
    levels.push({ id: level.id, elevation, height, rooms, openings });
  }
  const stairs: IBuildingPlansStair[] = [];
  const stairNames: Set<string> = new Set();
  for (const stair of props.stairs ?? []) {
    admitBuildingId(stair.id, stairNames, "building.stairs");
    stairs.push(prepareBuildingStair(stair, levels));
  }
  for (const level of levels)
    for (const room of level.rooms) {
      const floor: IBuildingPlansRegion = room.floor ?? room.region;
      room.support = buildingWalkable(
        room.region.rings,
        floor.rings,
        floor.anchor,
        wall / 2,
        `level "${level.id}".rooms.${room.id}`,
      );
    }
  return { kind: "plan", levels, stairs, wall, slab, color };
}
