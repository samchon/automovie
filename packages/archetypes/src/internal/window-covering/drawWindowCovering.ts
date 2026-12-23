import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { CURTAIN_SPACINGS } from "./CURTAIN_SPACINGS";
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

/**
 * What keeps the parts of a curtain apart.
 *
 * @todo The compiler has no check that named parts keep clear of each other,
 * of the wall and of the floor over their joints' travel. Once it has, the
 * curtain names those pairs and these sums over its own sizes go.
 */
const CURTAIN_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, panelWidth: -2, rodDiameter: -2 },
    minimum: 0,
    reason: "Both closed sides hang between the ends of the rod.",
  },
  {
    terms: { mountHeight: 1, drop: -1, rodDiameter: -1.5 },
    minimum: 0,
    reason: "The leading hems hang clear of the floor.",
  },
  {
    // A ring is a fifth of the rod's diameter thick along the rod.
    terms: {
      panelWidth: 1,
      hemWidth: -1,
      drawTravel: -1,
      rodDiameter: -0.2 * CURTAIN_SPACINGS,
    },
    minimum: 0,
    reason: "The gathered rings stand beside one another.",
  },
  {
    // A ring reaches 1.1 rod diameters behind the rod's axis.
    terms: { wallGap: 1, rodDiameter: -1.1 },
    minimum: 0,
    reason: "The rings slide clear of the wall.",
  },
  {
    terms: { drop: 1, wandLength: -1 },
    minimum: 0,
    reason: "The wand ends above the bottom of the hem.",
  },
  {
    terms: { hemWidth: 1, wandDiameter: -1 },
    minimum: 0,
    reason: "The wand hangs in front of the leading hem.",
  },
];

/**
 * What keeps the parts of a blind of this many slats apart.
 *
 * @todo The compiler has no check that named parts keep clear of each other
 * and of the floor over their joints' travel. Once it has, the blind names
 * those pairs and these sums over its own sizes go, except the cord's fit in
 * its tassel.
 */
function blindsConstraints(
  slatCount: number,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  return [
    {
      terms: { mountHeight: 1, drop: -1 },
      minimum: 0,
      reason: "The lowered bar hangs above the floor.",
    },
    {
      terms: {
        drop: 1,
        headHeight: -1,
        bottomHeight: -1,
        stackPitch: -slatCount - 2,
      },
      minimum: 0,
      reason: "The lowered slats hang farther apart than in the stack.",
    },
    {
      terms: { stackPitch: 1, slatThickness: -1 },
      minimum: 0,
      reason: "The stacked slats lie on one another.",
    },
    {
      terms: { headDepth: 1, slatDepth: -1 },
      minimum: 0,
      reason: "The slats stack below the head rail.",
    },
    {
      terms: { drop: 1, headHeight: -1, wandLength: -1 },
      minimum: 0,
      reason: "The tilt wand ends above the bottom of the blind.",
    },
    {
      terms: { headHeight: 1, wandDiameter: -2 },
      minimum: 0,
      reason: "The tilt wand hangs in front of the slats.",
    },
    {
      terms: { headHeight: 1, tasselDiameter: -2 },
      minimum: 0,
      reason: "The tassel hangs in front of the slats.",
    },
    {
      terms: { tasselDiameter: 1, cordDiameter: -1 },
      minimum: 0,
      reason: "The tassel holds the end of the cord.",
    },
    {
      terms: {
        mountHeight: 1,
        cordLength: -1,
        tasselLength: -1,
        drop: -1,
        bottomHeight: 1,
        stackPitch: slatCount + 1,
      },
      minimum: 0,
      reason: "The tassel stays above the floor when the blind is raised.",
    },
  ];
}

/** What keeps the parts of the chosen kind apart; the cloth has one part. */
function constraintsOf(
  params: AutoMovieArchetypeWindowCovering.IParams,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  if (params.kind === "curtain") return CURTAIN_CONSTRAINTS;
  return params.kind === "blinds" ? blindsConstraints(params.slatCount) : [];
}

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
    constraints: constraintsOf(params),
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
