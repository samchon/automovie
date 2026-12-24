import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_KINDS } from "./WORN_PROP_DRAW_KINDS";
import { WORN_PROP_DRAW_LAWS } from "./WORN_PROP_DRAW_LAWS";
import { WORN_PROP_DRAW_UNITS } from "./WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

type Stated = Readonly<Partial<Record<WornPropDrawDimension, number>>>;

/** The shell's outline over its rim's, authored where the author states none. */
const HELMET_SHARES = {
  browShare: 0.86,
  domeShare: 0.55,
  topShare: 0.12,
} as const;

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
      browShare: { ...share, source: "The shell narrows from its rim." },
      domeShare: { ...share, source: "The dome is narrower than the brow." },
      topShare: { ...share, source: "The dome ends in a small flat top." },
    },
  } as const;
  const published = statedOrPublished<WornPropDrawDimension>(
    WORN_PROP_DRAW_BANDS[kind],
    WORN_PROP_DRAW_UNITS,
    fixed,
  );
  const draw: IAutoMovieModelDraw<WornPropDrawDimension> = {
    family: "wearable",
    units: WORN_PROP_DRAW_UNITS,
    seed,
    fixed,
    laws: openLaws<WornPropDrawDimension>(fixed, Object.fromEntries(
      Object.entries(WORN_PROP_DRAW_LAWS[kind]).filter(([size]) => {
        const piece = PIECES[size];
        return piece === undefined || fixed[piece] !== undefined;
      }),
    )),
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(WORN_PROP_DRAW_KINDS.map((name) => [
          name,
          name === kind
            ? {
                bands: published.bands,
                limits: {
                  ...published.limits,
                  ...limits[name],
                  ...statedLimits<WornPropDrawDimension>(fixed, WORN_PROP_DRAW_UNITS, LESSER),
                },
              }
            : { bands: WORN_PROP_DRAW_BANDS[name], limits: limits[name] },
        ])),
      },
    },
    constraints: constraintsOf(kind, fixed),
  };
  return kind === "helmet" ? withReference(draw, HELMET_SHARES) : draw;
}

/** What the sizes of one kind owe to each other. */
function constraintsOf(
  kind: Exclude<WornPropDrawKind, "hat">,
  stated: Stated,
): readonly IAutoMovieModelConstraint<WornPropDrawDimension>[] {
  switch (kind) {
    case "helmet":
      return [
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
        {
          terms: { browShare: 1, domeShare: -1 },
          minimum: 0,
          reason: "The shell narrows from the brow to the dome.",
        },
        {
          terms: { domeShare: 1, topShare: -1 },
          minimum: 0,
          reason: "The shell narrows from the dome to its top.",
        },
      ];
    case "watch":
      return stated.minuteLength === undefined
        ? []
        : [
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
              terms: { minuteLength: 1, hourLength: -1 },
              minimum: 0,
              reason: "The hour hand is the shorter one.",
            },
          ];
    case "spectacles":
      return [];
  }
}
