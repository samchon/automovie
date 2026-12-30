import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { BLINDS_BUILD } from "./BLINDS_BUILD";
import { CURTAIN_BUILD } from "./CURTAIN_BUILD";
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
    whole: true,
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

/** The dimensions of the window covering family. */
export function drawWindowCovering(
  params: AutoMovieArchetypeWindowCovering.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // A dimension of another kind reaches the chosen kind's limits and is
  // reported.
  const {
    location: _location,
    id: _id,
    colors: _colors,
    kind,
    ...sizes
  } = params;
  const {
    spacings: _spacings,
    fittings: _fittings,
    cloth: _cloth,
    build: _build,
    ...fixed
  }: Pick<
    Partial<AutoMovieArchetypeWindowCovering.ICurtainParams>,
    "spacings" | "fittings"
  > &
    Pick<AutoMovieArchetypeWindowCovering.ICurtainPanelParams, "cloth"> &
    Pick<AutoMovieArchetypeWindowCovering.IBlindsParams, "build"> &
    Partial<Record<Dimension, number>> = sizes;
  const spacings = countLimit<Dimension>(1, "Every side needs two end eyelets.", MOST_COPIES - 1);
  return {
    family: "windowCovering",
    units: WINDOW_COVERING_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: kind === "blinds" ? fixed : { ...fixed, spacings: _spacings ?? CURTAIN_BUILD.spacings },
    ...(kind === "blinds" ? {} : { limits: { spacings } }),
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

/**
 * The order in which a curtain's parts lie along its rod.
 *
 * They are sums of sizes, since rings that were drawn past one another would be
 * apart again. Clearance behind the rings to the wall plane is checked by the
 * model's `clear` relation.
 */
function curtainConstraints(
  params: AutoMovieArchetypeWindowCovering.ICurtainParams,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  const { ring, tube, finial } = {
    ...CURTAIN_BUILD.fittings,
    ...params.fittings,
  };
  const spacings = params.spacings ?? CURTAIN_BUILD.spacings;
  return [
    {
      terms: { rodDiameter: { operator: "-", left: { operator: "-", left: ring, right: tube }, right: 0.5 } },
      minimum: 0,
      reason: "The rod passes through its rings.",
    },
    {
      terms: { width: 1, panelWidth: -2, rodDiameter: { operator: "*", left: -2, right: { operator: "+", left: finial, right: tube } } },
      minimum: 0,
      reason: "Both closed sides hang between the ends of the rod.",
    },
    {
      // A ring is as thick along the rod as its bar.
      terms: {
        panelWidth: 1,
        hemWidth: -1,
        drawTravel: -1,
        rodDiameter: { operator: "*", left: { operator: "*", left: -2, right: tube }, right: spacings },
      },
      minimum: 0,
      reason: "The gathered rings stand beside one another.",
    },
    {
      terms: { drop: 1, wandLength: -1 },
      minimum: 0,
      reason: "The wand ends above the bottom of the hem.",
    },
  ];
}

/**
 * The order in which the parts of a blind lie.
 *
 * They hold with the slats level, as a blind is raised.
 */
function blindsConstraints(
  params: AutoMovieArchetypeWindowCovering.IBlindsParams,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  const { slatCount } = params;
  const { fitting } = { ...BLINDS_BUILD, ...params.build };
  return [
    {
      terms: {
        drop: 1,
        headHeight: -1,
        bottomHeight: -1,
        stackPitch: { operator: "-", left: -2, right: slatCount },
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
      terms: { headHeight: fitting, wandDiameter: -1 },
      minimum: 0,
      reason: "The tilt wand hangs in front of the slats.",
    },
    {
      terms: { headHeight: fitting, tasselDiameter: -1 },
      minimum: 0,
      reason: "The tassel hangs in front of the slats.",
    },
    {
      terms: { headHeight: fitting, cordDiameter: -1 },
      minimum: 0,
      reason: "The cord hangs in front of the slats.",
    },
  ];
}

/** The order of the chosen kind's parts; the cloth has one part. */
function constraintsOf(
  params: AutoMovieArchetypeWindowCovering.IParams,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  if (params.kind === "curtain") return curtainConstraints(params);
  return params.kind === "blinds" ? blindsConstraints(params) : [];
}
