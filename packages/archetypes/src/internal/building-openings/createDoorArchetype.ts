import type { IAutoMovieModelChoice, IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { DOOR_BANDS } from "./DOOR_BANDS";
import { DOOR_SIZES } from "./DOOR_SIZES";
import { DOOR_UNITS } from "./DOOR_UNITS";
import { declareDoor } from "./declareDoor";

/** Declare a framed door with a moving leaf and its hardware. */
export function createDoorArchetype(
  params: AutoMovieArchetypeDoor.IParams,
  seed?: number,
  joint: "leaf" | "hinge" = "hinge",
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance | "leaf",
  AutoMovieArchetypeDoor.Dimension
> {
  const latchBackset: IAutoMovieModelChoice<
    AutoMovieArchetypeDoor.Dimension,
    AutoMovieArchetypeDoor.Backset
  > = { value: params.latchBackset, options: DOOR_SIZES.backset };
  const { mass, swing, latchTurn, force, hardwareHeight, grip, projection, backset } = params;
  const bands = (hardware: keyof typeof DOOR_BANDS) => {
    const { mass: stockMass, force: stockForce, ...rest } = DOOR_BANDS[hardware];
    return {
      ...rest,
      ...(mass === undefined ? { mass: stockMass! } : {}),
      ...(force === undefined ? { force: stockForce! } : {}),
    };
  };
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeDoor.Dimension> = {
    family: "door",
    units: DOOR_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { mass, swing, latchTurn, force, hardwareHeight, grip, projection, backset },
    limits: {
      ...(params.hardware === "knob" ? {
        grip: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive knob diameter" },
        projection: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive knob centre projection" },
        latchTurn: { minimum: 0, maximum: null, open: "minimum", unit: "degrees", source: "Positive spindle travel" },
      } : {}),
      ...(params.hardware === "plate" ? {
        backset: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive plate centre inset" },
      } : {}),
      ...(mass === undefined ? {} : {
        mass: { minimum: 0, open: "minimum", maximum: null, unit: "kg", source: "Positive authored mass of the framed assembly" },
      }),
      ...(force === undefined ? {} : {
        force: { minimum: 0, maximum: 22.2, unit: "N", source: "2010 ADA Standards 404.2.9, interior door opening force" },
      }),
    },
    choices: {
      hinge: {
        value: params.hinge ?? "right",
        options: { right: {}, left: {} },
      },
      nominalWidth: { value: params.nominalWidth, options: DOOR_SIZES.width },
      nominalHeight: {
        value: params.nominalHeight,
        options: DOOR_SIZES.height,
      },
      nominalThickness: {
        value: params.nominalThickness,
        options: DOOR_SIZES.thickness,
      },
      kind: {
        value: params.kind ?? "hinged",
        options: {
          hinged: {
            choices: {
              hardware: {
                value: params.hardware ?? "lever",
                options: {
                  lever: {
                    bands: bands("lever"),
                    choices: {
                      latchBackset,
                      lever: { value: params.lever, options: DOOR_SIZES.lever },
                    },
                  },
                  knob: { bands: bands("knob"), choices: { latchBackset } },
                  plate: { bands: bands("plate") },
                },
              },
            },
          },
          sliding: { bands: bands("sliding"), choices: { latchBackset } },
        },
      },
    },
  };
  return declareDoor(params, draw, joint);
}
