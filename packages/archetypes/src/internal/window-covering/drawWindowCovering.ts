import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { WINDOW_COVERING_UNITS } from "./WINDOW_COVERING_UNITS";

type Dimension = AutoMovieArchetypeWindowCovering.Dimension;

function authored(
  unit: "m" | "kg" | "degrees",
  source: string,
  maximum: Dimension | null = null,
): {
  required: true;
  unit: "m" | "kg" | "degrees";
  minimum: number;
  maximum: Dimension | null;
  open: "minimum" | "both";
  source: string;
} {
  return {
    required: true,
    unit,
    minimum: 0,
    maximum,
    open: maximum === null ? "minimum" : "both",
    source,
  };
}

const CURTAIN_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: authored("m", "Authored: the rod length along X."),
  drop: authored("m", "Authored: the hanging length of the panels.", "mountHeight"),
  mountHeight: authored("m", "Authored: the height of the rod above the floor."),
  panelWidth: authored("m", "Authored: the width of each of the two panels.", "width"),
  panelThickness: authored("m", "Authored: the panel fabric thickness."),
  rodDiameter: authored("m", "Authored: the diameter of the rod.", "width"),
  drawTravel: authored("m", "Authored: how far each panel draws aside.", "width"),
  wandLength: authored("m", "Authored: the length of the draw wand.", "drop"),
  wandDiameter: authored("m", "Authored: the diameter of the draw wand.", "wandLength"),
  mass: authored("kg", "Authored: the mass of the rod, panels and wand."),
};

const BLINDS_LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: authored("m", "Authored: the blind width along X."),
  drop: authored("m", "Authored: the length from the head rail top to the bottom bar.", "mountHeight"),
  mountHeight: authored("m", "Authored: the height of the head rail top above the floor."),
  headHeight: authored("m", "Authored: the head rail height.", "drop"),
  headDepth: authored("m", "Authored: the head rail depth along Z."),
  slatPitch: authored("m", "Authored: the greatest distance between neighbouring slats.", "drop"),
  slatDepth: authored("m", "Authored: the slat depth along Z.", "headDepth"),
  slatThickness: authored("m", "Authored: the slat thickness.", "slatPitch"),
  bottomHeight: authored("m", "Authored: the bottom bar height.", "drop"),
  tiltTravel: authored("degrees", "Authored: the greatest turn of the slats from level."),
  wandLength: authored("m", "Authored: the length of the tilt wand.", "drop"),
  wandDiameter: authored("m", "Authored: the diameter of the tilt wand.", "wandLength"),
  cordLength: authored("m", "Authored: the hanging length of the lift cord.", "drop"),
  cordDiameter: authored("m", "Authored: the diameter of the lift cord.", "cordLength"),
  mass: authored("kg", "Authored: the mass of the whole blind."),
};

/** The dimensions of the window covering family. */
export function drawWindowCovering(
  params: AutoMovieArchetypeWindowCovering.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // A dimension of the other kind reaches the chosen kind's limits and is
  // refused.
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "windowCovering",
    units: WINDOW_COVERING_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: kind === "curtain"
      ? [
          {
            terms: { width: 1, panelWidth: -2, drawTravel: -2 },
            minimum: 0,
            reason: "Both drawn panels stay on the rod.",
          },
          {
            terms: { mountHeight: 1, drop: -1, rodDiameter: -0.5 },
            minimum: 0,
            reason: "The panels hang clear of the floor.",
          },
        ]
      : [
          {
            terms: { drop: 1, headHeight: -1, bottomHeight: -1, slatPitch: -1 },
            minimum: 0,
            reason: "At least one slat hangs between the head rail and the bottom bar.",
          },
          {
            terms: { drop: 1, headHeight: -1, wandLength: -1 },
            minimum: 0,
            reason: "The tilt wand ends above the bottom of the blind.",
          },
          {
            terms: { drop: 1, headHeight: -1, cordLength: -1 },
            minimum: 0,
            reason: "The lift cord ends above the bottom of the blind.",
          },
        ],
    choices: {
      kind: {
        value: kind,
        options: {
          curtain: { limits: CURTAIN_LIMITS },
          blinds: { limits: BLINDS_LIMITS },
        },
      },
    },
  };
}
