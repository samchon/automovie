import type { IAutoMovieModelChoice, IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { DOOR_BANDS } from "./DOOR_BANDS";
import { DOOR_DRAW_UNITS } from "./DOOR_DRAW_UNITS";
import { DOOR_SIZES } from "./DOOR_SIZES";
import type { DoorDrawDimension } from "./DoorDrawDimension";
import { constrainDoorDeadbolt } from "./constrainDoorDeadbolt";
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
  const { kind = "hinged", hinge = "right", hardware = "lever", deadbolt } = params;
  const bands = (kit: keyof typeof DOOR_BANDS) => {
    const { mass: stockMass, force: stockForce, ...rest } = DOOR_BANDS[kit];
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
          constraints: constrainDoorDeadbolt(hardware),
        }),
    ...(kind === "sliding"
      ? {}
      : {
          laws: {
            opening: {
              type: "swing-clearance",
              width: "width",
              thickness: "thickness",
              angle: "swing",
            },
          },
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
        value: hinge,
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
        value: kind,
        options: {
          hinged: {
            choices: {
              hardware: {
                value: hardware,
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
  return declareDoor(params, { kind, hinge, hardware }, draw, joint);
}
