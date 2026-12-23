import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { WINDOW_COVERING_UNITS } from "./WINDOW_COVERING_UNITS";

type Dimension = AutoMovieArchetypeWindowCovering.Dimension;

const CURTAIN_LIMITS = authoredLimits<Dimension>(WINDOW_COVERING_UNITS, {
  width: "The length of the rod along X.",
  drop: "The hanging length of the leading hems.",
  mountHeight: "The height of the rod's axis above the floor.",
  wallGap: "The distance from the rod's axis to the wall behind it.",
  panelWidth: "The width each closed side covers.",
  hemWidth: "The width of the stiff hem at each leading edge.",
  hemThickness: "The thickness of the stiff hems.",
  rodDiameter: "The diameter of the rod.",
  drawTravel: "The way each leading edge draws aside.",
  wandLength: "The length of the draw wand.",
  wandDiameter: "The diameter of the draw wand.",
  mass: "The mass of the rod, rings, hems and wand without the cloth.",
});

const CURTAIN_PANEL_LIMITS = authoredLimits<Dimension>(WINDOW_COVERING_UNITS, {
  width: "The width of the cloth laid flat.",
  length: "The hanging length of the cloth.",
  thickness: "The thickness of the cloth.",
  arealMass: "The mass of a square metre of the cloth.",
});

const BLINDS_LIMITS: ReturnType<typeof authoredLimits<Dimension>> = {
  ...authoredLimits<Dimension>(WINDOW_COVERING_UNITS, {
    width: "The width of the blind along X.",
    drop: "The length from the head rail's top to the bottom of the lowered bar.",
    mountHeight: "The height of the head rail's top above the floor.",
    headHeight: "The height of the head rail.",
    headDepth: "The depth of the head rail along Z.",
    slatDepth: "The depth of the slats and the bottom bar along Z.",
    slatThickness: "The thickness of a slat.",
    stackPitch: "The height each slat takes up in the raised stack.",
    bottomHeight: "The height of the bottom bar.",
    wandLength: "The length of the tilt wand.",
    wandDiameter: "The diameter of the tilt wand.",
    cordLength: "The length of the lift cord below the head rail when lowered.",
    cordDiameter: "The diameter of the lift cord.",
    tasselLength: "The length of the tassel at the end of the lift cord.",
    tasselDiameter: "The diameter of the tassel.",
    mass: "The mass of the whole blind.",
  }),
  slatCount: {
    required: true,
    unit: "",
    minimum: 1,
    maximum: null,
    source: "The number of slats between the head rail and the bottom bar.",
  },
  tiltTravel: {
    required: true,
    unit: "degrees",
    minimum: 0,
    maximum: 90,
    open: "minimum",
    source: "The turn of the slats either way from level, at most upright.",
  },
};

/** What the blind's cord and tassel need to exist. */
const BLINDS_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { tasselDiameter: 1, cordDiameter: -1 },
    minimum: 0,
    reason: "The tassel holds the end of the cord.",
  },
];

/** The dimensions of the window covering family. */
export function drawWindowCovering(
  params: AutoMovieArchetypeWindowCovering.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // A dimension of another kind reaches the chosen kind's limits and is
  // refused.
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "windowCovering",
    units: WINDOW_COVERING_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: params.kind === "blinds" ? BLINDS_CONSTRAINTS : [],
    choices: {
      kind: {
        value: kind,
        options: {
          curtain: { limits: CURTAIN_LIMITS },
          curtainPanel: { limits: CURTAIN_PANEL_LIMITS },
          blinds: { limits: BLINDS_LIMITS },
        },
      },
    },
  };
}
