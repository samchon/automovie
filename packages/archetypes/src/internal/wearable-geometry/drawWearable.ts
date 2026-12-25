import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_KINDS } from "./WORN_PROP_DRAW_KINDS";
import { WORN_PROP_DRAW_LAWS } from "./WORN_PROP_DRAW_LAWS";
import { WORN_PROP_DRAW_UNITS } from "./WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

type Stated = Readonly<Partial<Record<WornPropDrawDimension, number>>>;

/** The sizes of each kind that are estimated where the author states none. */
const REFERENCES: Readonly<Partial<Record<WornPropDrawKind, Stated>>> = {
  // The shell's outline over its rim's.
  helmet: { browShare: 0.86, domeShare: 0.55, topShare: 0.12 },
};

/** Why each lesser size that an author states is above zero. */
const LESSER: Readonly<Partial<Record<WornPropDrawDimension, string>>> = {
  wristDepth: "A wrist fills the strap.",
  crownReach: "The crown stands out of the case.",
  bezelDepth: "The bezel is pressed toward 12 o'clock.",
  buckleWidth: "The buckle spans the strap.",
  buckleLength: "The buckle closes the strap.",
  buckleThickness: "The buckle closes the strap.",
  minuteLength: "The hand points at a minute.",
  hourLength: "The hand points at an hour.",
  handWidth: "The hands are seen on the dial.",
  handHeight: "A hand is a thin plate.",
  templeBend: "The temple runs straight to the ear.",
  templeHold: "A hand takes the temple's straight run.",
  templeCut: "The temple's edges are cut.",
  templeHeight: "The hinge stands above the front's lower edge.",
  tipHeight: "The temple's tip hangs behind the ear.",
  noseHeight: "The pads stand on the nose.",
  padHeight: "A pad rests against the nose.",
  browHeight: "The shell rises to the brow.",
  domeHeight: "The dome closes over the brow.",
};

/** The size that brings each of these with it; without it the piece is absent. */
const PIECES: Readonly<Partial<Record<string, WornPropDrawDimension>>> = {
  wristDepth: "wristDiameter",
  crownReach: "crownDiameter",
  hourLength: "minuteLength",
  handWidth: "minuteLength",
  handHeight: "minuteLength",
};

/** The sizes that a piece is stated by; what is said of an absent piece is left out. */
const WHOLE: ReadonlySet<string | undefined> = new Set(Object.values(PIECES));

/** What the sizes of one kind owe to each other. */
const CONSTRAINTS: Readonly<
  Record<
    Exclude<WornPropDrawKind, "hat">,
    readonly IAutoMovieModelConstraint<WornPropDrawDimension>[]
  >
> = {
  helmet: [
    {
      terms: { height: 1, domeHeight: -1 },
      minimum: 0,
      reason: "The cap lies over the head.",
    },
    {
      terms: { domeHeight: 1, browHeight: -1 },
      minimum: 0,
      reason: "The dome closes over the brow.",
    },
  ],
  watch: [
    {
      terms: { width: 0.5, minuteLength: -1 },
      minimum: 0,
      reason: "The minute hand turns inside the dial's width.",
    },
    {
      terms: { caseLength: 0.5, minuteLength: -1 },
      minimum: 0,
      reason: "The minute hand turns inside the dial's length.",
    },
    {
      terms: { width: 0.5, hourLength: -1 },
      minimum: 0,
      reason: "The hour hand turns inside the dial's width.",
    },
    {
      terms: { caseLength: 0.5, hourLength: -1 },
      minimum: 0,
      reason: "The hour hand turns inside the dial's length.",
    },
  ],
  spectacles: [],
};

/**
 * The dimensions of a watch, spectacles or a cycling helmet. Each hat states its
 * own, beside its cut.
 *
 * A watch and spectacles take the published figure of each size their author
 * leaves out.
 */
export function drawWearable(
  kind: Exclude<WornPropDrawKind, "hat">,
  { location, id, kind: selector, ...fixed }: Stated & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind?: WornPropDrawKind;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<WornPropDrawDimension> {
  const span = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured wearable span.",
  } as const;
  const mass = { ...span, unit: "kg", source: "Weighed item." } as const;
  const { required, ...free } = span;
  const share = {
    required: true,
    minimum: 0,
    maximum: 1,
    open: "both",
    unit: "",
  } as const;
  const limits = {
    watch: {
      // A closed strap's length follows from the wrist, so no length is asked.
      depth: {
        ...(fixed.wristDiameter === undefined ? span : free),
        minimum: "caseLength",
      },
      strapWidth: { ...span, maximum: "width" }, thickness: span,
      wristDiameter: free,
      crownDiameter: { ...free, maximum: "height" },
    },
    spectacles: {
      width: span,
      thickness: { ...span, maximum: "height", open: "both" }, mass,
    },
    hat: { thickness: span, mass },
    helmet: {
      width: span, depth: span, height: span, thickness: span, mass,
      holdShare: { ...share, source: "Palm height on the side panel." },
      browShare: { ...share, source: "The brow's outline is a share of the rim's." },
      domeShare: { ...share, source: "The dome's outline is a share of the rim's." },
      topShare: { ...share, source: "The dome ends in a small flat top." },
    },
  } as const;
  const laws = Object.fromEntries(
    Object.entries(WORN_PROP_DRAW_LAWS[kind]).filter(([size]) => {
      const piece = PIECES[size];
      return piece === undefined || fixed[piece] !== undefined;
    }),
  );
  const lesser = Object.fromEntries(
    Object.entries(LESSER).filter(
      ([size]) =>
        Object.hasOwn(laws, size) ||
        (kind === "watch" &&
          size === "minuteLength" &&
          fixed.minuteLength !== undefined),
    ),
  );
  const draw: IAutoMovieModelDraw<WornPropDrawDimension> = {
    family: "wearable",
    units: WORN_PROP_DRAW_UNITS,
    seed,
    fixed,
    laws,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(WORN_PROP_DRAW_KINDS.map((name) => [
          name,
          name === kind
            ? {
                bands: WORN_PROP_DRAW_BANDS[kind],
                limits: {
                  ...limits[name],
                  ...authoredLimits<WornPropDrawDimension>(
                    WORN_PROP_DRAW_UNITS,
                    lesser,
                  ),
                },
              }
            : { bands: WORN_PROP_DRAW_BANDS[name], limits: limits[name] },
        ])),
      },
    },
    constraints: CONSTRAINTS[kind].filter(({ terms }) =>
      Object.keys(terms).every((size) => {
        const piece = PIECES[size] ?? size;
        return !WHOLE.has(piece) || fixed[piece as WornPropDrawDimension] !== undefined;
      }),
    ),
  };
  const reference = REFERENCES[kind];
  return reference === undefined ? draw : withReference(draw, reference);
}
