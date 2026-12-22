import type { IAutoMovieModelChoice, IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { CREATE_DOOR_MEASURES_PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";
import { DOOR_BANDS } from "./DOOR_BANDS";
import { DOOR_BAR } from "./DOOR_BAR";
import { DOOR_DRAW_UNITS } from "./DOOR_DRAW_UNITS";
import { DOOR_SIZES } from "./DOOR_SIZES";
import type { DoorDrawDimension } from "./DoorDrawDimension";
import { declareDoor } from "./declareDoor";

/** Declare a framed door with a moving leaf and its hardware. */
export function createDoorArchetype(
  params: AutoMovieArchetypeDoor.IParams,
  seed?: number,
  joint: "leaf" | "hinge" = "hinge",
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance | "leaf",
  DoorDrawDimension
> {
  const latchBackset: IAutoMovieModelChoice<
    DoorDrawDimension,
    AutoMovieArchetypeDoor.Backset
  > = { value: params.latchBackset, options: DOOR_SIZES.backset };
  const { mass, swing, latchTurn, force, hardwareHeight, grip, projection, backset } = params;
  const deadbolt = params.deadbolt;
  const bands = (hardware: keyof typeof DOOR_BANDS) => {
    const { mass: stockMass, force: stockForce, ...rest } = DOOR_BANDS[hardware];
    return {
      ...rest,
      ...(mass === undefined ? { mass: stockMass! } : {}),
      ...(force === undefined ? { force: stockForce! } : {}),
    };
  };
  const deadboltLimits: Readonly<
    Partial<Record<DoorDrawDimension, {
      minimum: number | DoorDrawDimension | null;
      maximum: number | DoorDrawDimension | null;
      open?: "minimum" | "maximum" | "both";
      unit: "m" | "degrees";
      source: string;
    }>>
  > = {
    deadboltRise: {
      minimum: 0,
      maximum: "height",
      open: "both",
      unit: "m",
      source: "The deadbolt stands above the door's hardware and inside the leaf.",
    },
    deadboltCylinderDiameter: {
      minimum: 0,
      maximum: "width",
      open: "both",
      unit: "m",
      source: "The lock cylinder lies on the leaf's exterior face.",
    },
    deadboltCylinderProjection: {
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "m",
      source: "The cylinder stands proud of the leaf's exterior face.",
    },
    deadboltThumbturnLength: {
      minimum: 0,
      maximum: "width",
      open: "both",
      unit: "m",
      source: "The thumbturn turns across the leaf's interior face.",
    },
    deadboltTurn: {
      minimum: 0,
      maximum: 360,
      open: "both",
      unit: "degrees",
      source: "The thumbturn turns less than one whole circle.",
    },
  };
  const draw: IAutoMovieModelDraw<DoorDrawDimension> = {
    family: "door",
    units: DOOR_DRAW_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      mass,
      swing,
      latchTurn,
      force,
      hardwareHeight,
      grip,
      projection,
      backset,
      ...(deadbolt === undefined
        ? {}
        : {
            deadboltRise: deadbolt.rise,
            deadboltCylinderDiameter: deadbolt.cylinderDiameter,
            deadboltCylinderProjection: deadbolt.cylinderProjection,
            deadboltThumbturnLength: deadbolt.thumbturnLength,
            deadboltTurn: deadbolt.turn,
          }),
    },
    ...(deadbolt === undefined
      ? {}
      : {
          constraints:
            params.hardware === "plate"
              ? [
                  {
                    terms: {
                      deadboltRise: 1,
                      deadboltCylinderDiameter: -0.5,
                    },
                    minimum:
                      CREATE_DOOR_MEASURES_PLATE_HEIGHT +
                      CREATE_DOOR_MEASURES_PLATE.height / 2 -
                      CREATE_DOOR_MEASURES_PULL_HEIGHT,
                    reason: "The deadbolt cylinder clears the push plate below it.",
                  },
                  {
                    terms: {
                      deadboltRise: 1,
                      deadboltCylinderDiameter: 0.5,
                      height: -1,
                    },
                    maximum: -CREATE_DOOR_MEASURES_PULL_HEIGHT,
                    reason: "The deadbolt cylinder stays inside the leaf's top edge.",
                  },
                ]
              : params.hardware === "knob"
                ? [
                    {
                      terms: {
                        deadboltRise: 1,
                        deadboltCylinderDiameter: -0.5,
                        grip: -0.5,
                      },
                      minimum: 0,
                      reason: "The deadbolt cylinder clears the knob below it.",
                    },
                    {
                      terms: {
                        hardwareHeight: 1,
                        deadboltRise: 1,
                        deadboltCylinderDiameter: 0.5,
                        height: -1,
                      },
                      maximum: 0,
                      reason: "The deadbolt cylinder stays inside the leaf's top edge.",
                    },
                  ]
                : [
                    {
                      terms: {
                        deadboltRise: 1,
                        deadboltCylinderDiameter: -0.5,
                      },
                      minimum: DOOR_BAR,
                      reason: "The deadbolt cylinder clears the lever stem below it.",
                    },
                    {
                      terms: {
                        hardwareHeight: 1,
                        deadboltRise: 1,
                        deadboltCylinderDiameter: 0.5,
                        height: -1,
                      },
                      maximum: 0,
                      reason: "The deadbolt cylinder stays inside the leaf's top edge.",
                    },
                  ],
        }),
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
                    limits: deadboltLimits,
                    choices: {
                      latchBackset,
                      lever: { value: params.lever, options: DOOR_SIZES.lever },
                    },
                  },
                  knob: { bands: bands("knob"), limits: deadboltLimits, choices: { latchBackset } },
                  plate: { bands: bands("plate"), limits: deadboltLimits },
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
