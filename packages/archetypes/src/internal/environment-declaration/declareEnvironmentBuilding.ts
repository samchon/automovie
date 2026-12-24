import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoom,
  IAutoMovieEnvironmentStair,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingFootprint";
import { declareBuildingDoor } from "./declareBuildingDoor";
import { declareBuildingWindow } from "./declareBuildingWindow";

/**
 * A building of levels or an exterior mass, as a declaration for the environment
 * compiler.
 *
 * @param props Floor plans or an exterior shell.
 * @param seed Explicit shared door seed. Omit to inherit distinct environment streams.
 * @returns The building and its inline opening declarations.
 */
export function declareEnvironmentBuilding(
  location: IAutoMovieCompilerLocation | undefined,
  props: AutoMovieArchetypeEnvironment.IBuildingProps,
  seed?: number,
): IAutoMovieEnvironmentBuilding | IAutoMovieEnvironmentMass {
  const finish: IAutoMovieEnvironmentFinish = {
    color: props.color,
    metallic: 0,
    roughness: 1,
    ...props.finish,
  };
  if (props.type === "exterior")
    return {
      type: "mass",
      outline: declareOutline(props.footprint),
      height: props.height,
      finish,
    };

  const declareFill = (
    opening: AutoMovieArchetypeEnvironment.IBuildingOpening,
  ): IAutoMovieEnvironmentOpeningFill =>
    opening.kind === "door"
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
          sill: opening.kind === "window" ? opening.sill : 0,
          fill: declareFill(opening),
        }),
      ),
    }),
  );
  return {
    type: "building",
    levels,
    wallThickness: props.wallThickness,
    slabThickness: props.slabThickness,
    finish,
    floor: props.floor ?? FLOOR,
    stairs: (props.stairs ?? []).map(
      ({ id, from, to, run, width, steps }): IAutoMovieEnvironmentStair => ({
        id,
        from,
        to,
        run: { type: "between", from: run.from, to: run.to },
        width,
        steps: { count: steps },
      }),
    ),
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

/**
 * The floors where the author states none, authored: darker than the walls so
 * that a picture tells them apart.
 */
const FLOOR: IAutoMovieEnvironmentFinish = {
  color: "#918575",
  metallic: 0,
  roughness: 1,
};
