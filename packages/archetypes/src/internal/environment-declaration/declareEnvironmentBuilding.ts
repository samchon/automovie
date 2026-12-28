import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoom,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingFootprint";
import { BUILDING_FLOOR } from "./BUILDING_FLOOR";
import { demandOpeningFill } from "./demandOpeningFill";
import { finishOf } from "./finishOf";

/** A building of levels, whose openings are empty or filled by what the caller supplies. */
export function declareEnvironmentBuilding(
  props: AutoMovieArchetypeEnvironment.IBuildingProps,
): IAutoMovieEnvironmentBuilding {
  const levels: IAutoMovieEnvironmentLevel[] = props.levels.map(
    ({ id, elevation, height, rooms, openings }): IAutoMovieEnvironmentLevel => ({
      id,
      height,
      ...(elevation === undefined ? {} : { elevation }),
      rooms: Object.entries(rooms).map(
        ([room, footprint]): IAutoMovieEnvironmentRoom => ({
          id: room,
          outline: declareOutline(footprint),
        }),
      ),
      openings: (openings ?? []).map(
        (opening): IAutoMovieEnvironmentOpening => ({
          id: opening.id,
          kind: opening.kind,
          wall: {
            from: opening.between.from,
            to: opening.between.to,
            ...(opening.edge === undefined ? {} : { edge: opening.edge }),
          },
          along: { align: "center", offset: opening.offset },
          sill: opening.sill ?? 0,
          fill: opening.fill === undefined
            ? { type: "void", width: opening.width, height: opening.height }
            : demandOpeningFill(opening.fill, opening.outline),
          ...(opening.outline === undefined ? {} : { outline: opening.outline }),
        }),
      ),
    }),
  );
  return {
    type: "building",
    levels,
    wallThickness: props.wallThickness,
    slabThickness: props.slabThickness,
    finish: finishOf(props.color, props.finish),
    floor: props.floor ?? BUILDING_FLOOR,
    stairs: props.stairs ?? [],
  };
}

function declareOutline(
  footprint: IAutoMovieArchetypeEnvironmentBuildingFootprint,
): IAutoMovieEnvironmentOutline {
  return footprint.type === "rectangle"
    ? {
        type: "rectangle",
        x: footprint.value.x,
        z: footprint.value.z,
        width: footprint.value.width,
        depth: footprint.value.depth,
      }
    : {
        type: "polygon",
        vertices: footprint.value.vertices,
        ...(footprint.value.holes === undefined
          ? {}
          : { holes: footprint.value.holes }),
      };
}
