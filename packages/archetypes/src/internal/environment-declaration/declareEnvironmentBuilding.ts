import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoom,
  IAutoMovieEnvironmentStair,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { IAutoMovieArchetypeEnvironmentBuildingFootprint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingFootprint";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { SPAN_THICKNESS } from "./SPAN_THICKNESS";
import { declareBuildingDoor } from "./declareBuildingDoor";

/**
 * A building of levels or an exterior mass, as a declaration for the environment
 * compiler, with the defaults of `buildingPlans` of automovie `aae68a6b2c`
 * (`building-construction/buildingPlans.ts`).
 *
 * @param props Floor plans or an exterior shell.
 * @param seed Draws the doors, each from its own name.
 * @returns The building, or the findings of every refused door.
 */
export function declareEnvironmentBuilding(
  props: AutoMovieArchetypeEnvironment.IBuildingProps,
  seed?: number,
): IAutoMovieResult<
  IAutoMovieEnvironmentBuilding | IAutoMovieEnvironmentMass,
  IAutoMovieArchetypeError,
  null
> {
  const finish: IAutoMovieEnvironmentFinish = {
    color: props.color ?? MASONRY,
    roughness: 1,
  };
  if (props.type === "exterior")
    return {
      success: true,
      value: {
        type: "mass",
        outline: declareOutline(props.footprint),
        height: props.height,
        finish,
      },
    };

  const errors: IAutoMovieArchetypeError[] = [];
  const declareFill = (
    level: string,
    opening: AutoMovieArchetypeEnvironment.IBuildingOpening,
  ): IAutoMovieEnvironmentOpeningFill | null => {
    if (opening.kind !== "door")
      return { type: "void", width: opening.width, height: opening.height };
    const door: ReturnType<typeof declareBuildingDoor> = declareBuildingDoor(
      opening,
      seed === undefined
        ? undefined
        : deriveArchetypeSeed(seed, `${level}/${opening.id}`),
    );
    if (!door.success) errors.push(...door.errors);
    return door.value;
  };
  const levels: IAutoMovieEnvironmentLevel[] = props.levels.map(
    ({ id, elevation, height, rooms, openings }): IAutoMovieEnvironmentLevel => ({
      id,
      height: height ?? STOREY,
      ...(elevation === undefined ? {} : { elevation }),
      rooms: Object.entries(rooms).map(
        ([room, footprint]): IAutoMovieEnvironmentRoom => ({
          id: room,
          outline: declareOutline(footprint),
        }),
      ),
      openings: (openings ?? []).flatMap(
        (opening): IAutoMovieEnvironmentOpening[] => {
          const fill: IAutoMovieEnvironmentOpeningFill | null = declareFill(
            id,
            opening,
          );
          if (fill === null) return [];
          return [
            {
              id: opening.id,
              kind: opening.kind,
              wall: {
                from: opening.between.from,
                to: opening.between.to,
                ...(opening.edge === undefined ? {} : { edge: opening.edge }),
              },
              ...(opening.offset === undefined
                ? {}
                : { along: { offset: opening.offset } }),
              ...(opening.kind === "window" ? { sill: opening.sill } : {}),
              fill,
            },
          ];
        },
      ),
    }),
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      type: "building",
      levels,
      wallThickness: props.wallThickness ?? WALL,
      slabThickness: props.slabThickness ?? SPAN_THICKNESS,
      finish,
      floor: { color: FLOOR, roughness: 1 },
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
    },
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

/** Neutral masonry. */
const MASONRY: string = "#c1b7a5";

/** The floors, darker than the walls so that a picture tells them apart. */
const FLOOR: string = "#918575";

/** The clear height of a storey for coarse staging, metres. */
const STOREY: number = 2.8;

/** The thickness of a wall, metres. */
const WALL: number = 0.15;
