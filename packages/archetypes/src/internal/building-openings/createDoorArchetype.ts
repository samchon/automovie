import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { quantity } from "../authored-measures/quantity";
import { roundedPanel } from "../table-geometry/roundedPanel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { DOOR_BANDS } from "./DOOR_BANDS";
import { DOOR_BUILD } from "./DOOR_BUILD";
import { DOOR_DRAW_UNITS } from "./DOOR_DRAW_UNITS";
import { DOOR_MOTIONS } from "./DOOR_MOTIONS";
import { DOOR_SIZES } from "./DOOR_SIZES";
import { DOOR_UNITS } from "./DOOR_UNITS";
import type { DoorDrawDimension } from "./DoorDrawDimension";
import { declareDoor } from "./declareDoor";

/**
 * Declare a framed door with a moving leaf and its hardware.
 *
 * @param joint What the joint that opens the leaf is called. Absent, it is called
 *   by how the leaf moves.
 */
export function createDoorArchetype(
  params: AutoMovieArchetypeDoor.IParams,
  seed: number | undefined,
  joint?: "leaf",
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoor.Affordance | "leaf",
  DoorDrawDimension
> {
  const build: AutoMovieArchetypeDoor.IBuild = {
    ...DOOR_BUILD,
    ...params.build,
  };
  const { width, height, thickness, mass, swing, latchTurn, force, hardwareHeight, grip, projection, backset } = params;
  const { kind = "hinged", hinge, hardware, deadbolt } = params;
  const motion = DOOR_MOTIONS[kind];
  const latchBackset = sized(
    "backset",
    params.latchBackset,
    DOOR_SIZES.backset,
    {
      backset,
    },
  );
  const bands = (kit: keyof typeof DOOR_BANDS) => {
    const {
      mass: stockMass,
      force: stockForce,
      swing: stockSwing,
      hardwareHeight: stockHeight,
      latchTurn: stockTurn,
      ...rest
    } = DOOR_BANDS[kit];
    return {
      ...rest,
      ...(hardwareHeight === undefined && stockHeight !== undefined
        ? { hardwareHeight: stockHeight }
        : {}),
      ...(latchTurn === undefined && stockTurn !== undefined
        ? { latchTurn: stockTurn }
        : {}),
      ...(swing === undefined && stockSwing !== undefined
        ? { swing: stockSwing }
        : {}),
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
  const hardwareHeightLimit: IAutoMovieModelLimit<DoorDrawDimension> = {
    minimum: 0,
    maximum: "height",
    open: "both",
    unit: "m",
    source: "The hardware stands on the leaf.",
  };
  const leverLatchTurnLimit: IAutoMovieModelLimit<DoorDrawDimension> =
    authoredLimit<DoorDrawDimension>(
      "degrees",
      "The lever turns to draw the latch.",
    );
  const draw: IAutoMovieModelDraw<DoorDrawDimension> = {
    family: "door",
    units: DOOR_DRAW_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      width,
      height,
      thickness,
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
    limits: {
      ...(mass === undefined ? {} : {
        mass: { minimum: 0, open: "minimum", maximum: null, unit: "kg", source: "A positive mass of the framed assembly" },
      }),
      ...(force === undefined ? {} : {
        force: { minimum: 0, maximum: null, unit: "N", source: "A door opens freely or under a force." },
      }),
    },
    choices: {
      hinge: {
        value: hinge,
        options: { right: {}, left: {} },
      },
      nominalWidth: sized("width", params.nominalWidth, DOOR_SIZES.width, {
        width,
      }),
      nominalHeight: sized("height", params.nominalHeight, DOOR_SIZES.height, {
        height,
      }),
      nominalThickness: sized(
        "thickness",
        params.nominalThickness,
        DOOR_SIZES.thickness,
        { thickness },
      ),
      kind: {
        value: kind,
        options: {
          hinged: {
            // Stated here, so that a sliding door reports a swing.
            ...(swing === undefined ? {} : {
              limits: {
                swing: { minimum: 0, maximum: 180, open: "minimum" as const, unit: "degrees" as const, source: "A leaf opens until it lies back against the wall" },
              },
            }),
            choices: {
              hardware: {
                value: hardware,
                options: {
                  // Hardware-specific limits live on their own options so
                  // plate and sliding reject dimensions belonging only to
                  // other hardware kinds even when authored.
                  lever: {
                    bands: bands("lever"),
                    limits: {
                      ...deadboltLimits,
                      ...(hardwareHeight === undefined
                        ? {}
                        : { hardwareHeight: hardwareHeightLimit }),
                      ...(latchTurn === undefined
                        ? {}
                        : { latchTurn: leverLatchTurnLimit }),
                    },
                    choices: {
                      latchBackset,
                      lever: sized("lever", params.lever, DOOR_SIZES.lever, {
                        grip,
                        projection,
                      }),
                    },
                  },
                  knob: {
                    bands: bands("knob"),
                    limits: {
                      ...deadboltLimits,
                      grip: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive knob diameter" },
                      projection: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive knob centre projection" },
                      latchTurn: { minimum: 0, maximum: null, open: "minimum", unit: "degrees", source: "Positive spindle travel" },
                      ...(hardwareHeight === undefined
                        ? {}
                        : { hardwareHeight: hardwareHeightLimit }),
                    },
                    choices: { latchBackset },
                  },
                  plate: {
                    bands: bands("plate"),
                    limits: {
                      ...deadboltLimits,
                      backset: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Positive plate centre inset" },
                    },
                  },
                },
              },
            },
          },
          sliding: {
            bands: bands("sliding"),
            ...(hardwareHeight === undefined
              ? {}
              : { limits: { hardwareHeight: hardwareHeightLimit } }),
            choices: { latchBackset },
          },
        },
      },
    },
  };
  const door = declareDoor(params, draw, joint ?? motion.joint, build, motion);
  if (params.detail !== "high") return door;
  const dim = quantity<DoorDrawDimension>;
  return Detail.apply(door, {
    detail: params.detail,
    drawings: [
      { part: "leaf", form: roundedPanel(dim("width"), dim("height"), dim("thickness"), 0.1) },
      { part: "head", form: roundedPanel(dim("width"), build.jamb, build.frame, 0.08) },
    ],
  });
}

/**
 * One of a catalogue's sizes, or the author's own in its place: a figure the
 * author states needs no name, and one stated beside a name is reported.
 */
function sized<Name extends string>(
  what: string,
  name: Name | undefined,
  catalogue: Readonly<
    Record<Name, IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>>
  >,
  stated: Readonly<
    Partial<Record<AutoMovieArchetypeDoor.Dimension, number | undefined>>
  >,
): IAutoMovieModelChoice<DoorDrawDimension> {
  const keys = Object.keys(stated) as AutoMovieArchetypeDoor.Dimension[];
  if (keys.every((key) => stated[key] === undefined))
    return { value: name, options: catalogue };
  return {
    value: name ?? "stated",
    options: {
      stated: {
        limits: Object.fromEntries(
          keys.map((key) => [
            key,
            authoredLimit(
              DOOR_UNITS[key],
              `The author's own ${what} has a ${key}.`,
            ),
          ]),
        ),
      },
    },
  };
}
