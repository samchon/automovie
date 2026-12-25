import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoom,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingFootprint";
import { BUILDING_FLOOR } from "./BUILDING_FLOOR";
import { declareBuildingDoor } from "./declareBuildingDoor";
import { declareBuildingWindow } from "./declareBuildingWindow";
import { finishOf } from "./finishOf";

/**
 * A building of levels, as a declaration for the environment compiler.
 *
 * @param props Floor plans and stairs.
 * @param seed Explicit shared door seed. Omit to inherit distinct environment streams.
 * @returns The building and its inline opening declarations.
 */
export function declareEnvironmentBuilding(
  location: IAutoMovieCompilerLocation | undefined,
  props: AutoMovieArchetypeEnvironment.IBuildingProps,
  seed?: number,
): IAutoMovieEnvironmentBuilding {
  const declareFill = (
    opening: AutoMovieArchetypeEnvironment.IBuildingOpening,
  ): IAutoMovieEnvironmentOpeningFill =>
    opening.fill !== undefined
      ? opening.fill
      : opening.door !== undefined
        ? declareBuildingDoor(location, opening, seed)
        : opening.window !== undefined
          ? declareBuildingWindow(location, opening, props.wallThickness, seed)
          : { type: "void", width: opening.width, height: opening.height };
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
          fill: declareFill(opening),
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
