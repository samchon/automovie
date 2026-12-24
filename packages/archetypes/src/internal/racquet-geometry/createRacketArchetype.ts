import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { roundSize } from "../authored-measures/roundSize";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { withReference } from "../authored-measures/withReference";
import { RACKET_BANDS } from "./RACKET_BANDS";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";
import { RACKET_LAWS } from "./RACKET_LAWS";
import { RACKET_REFERENCE } from "./RACKET_REFERENCE";
import { RACKET_RULES } from "./RACKET_RULES";
import { RACKET_SHAPES } from "./RACKET_SHAPES";
import { RACKET_UNITS } from "./RACKET_UNITS";
import { declareRacket } from "./declareRacket";

type Kind = AutoMovieArchetypeRacket.Kind;
type Dimension = AutoMovieArchetypeRacket.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** What the author measures on every racket of a kind, a maker's or not. */
const MEASURED: Readonly<Record<Kind, readonly Dimension[]>> = {
  tennis: ["handleLength", "thickness", "neckRadius", "rimWidth"],
  badminton: ["handleLength", "thickness"],
  squash: [
    "length",
    "headWidth",
    "headLength",
    "handleLength",
    "thickness",
    "mass",
  ],
  tableTennis: ["mass", "thickness"],
  padel: ["headWidth", "headLength", "handleLength", "thickness"],
};

/** Declare a racket or a table tennis bat, a maker's or its author's own. */
export function createRacketArchetype(
  params: AutoMovieArchetypeRacket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRacket.Affordance, Dimension> {
  const { kind } = params;
  const shape = RACKET_SHAPES[kind];
  const laws = RACKET_LAWS[kind];
  const throat =
    shape.type === "blade" ? undefined : (params.throat ?? shape.throat);
  const grip = gripOf(kind, params);
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    ...grip.constraints,
  ];
  if (throat === "split")
    constraints.push({
      terms: { ...grip.across, neckRadius: -2 },
      minimum: 0,
      reason: "The neck must fit within the grip.",
    });
  if (shape.type === "strung") {
    constraints.push(
      {
        terms: {
          headWidth: 1,
          rimWidth: -2,
          stringGauge: -(params.mains ?? shape.mains),
        },
        minimum: 0,
        reason: "The opening must accommodate all main strings.",
      },
      {
        terms: {
          headLength: 1,
          rimWidth: -2,
          stringGauge: -(params.crosses ?? shape.crosses),
        },
        minimum: 0,
        reason: "The opening must accommodate all cross strings.",
      },
    );
  }
  if (kind === "tennis")
    constraints.push(
      {
        terms: { headWidth: 1, rimWidth: -2 },
        maximum: 0.292,
        reason: `${RACKET_ITF_SOURCE}: the hitting surface at most 29.2 cm wide`,
      },
      {
        terms: { headLength: 1, rimWidth: -2 },
        maximum: 0.394,
        reason: `${RACKET_ITF_SOURCE}: the hitting surface at most 39.4 cm long`,
      },
    );
  if (kind === "tableTennis")
    constraints.push({
      terms: { thickness: 1, rubberThickness: -2 },
      minimum: 0,
      reason: "A blade lies between both rubbers.",
    });
  if (kind === "padel")
    constraints.push(
      {
        terms: {
          headWidth: 0.5,
          holePitch: -(params.holeRings ?? 3),
          holeDiameter: -0.5,
        },
        minimum: 0,
        reason: "The outermost holes lie within the head.",
      },
      {
        terms: { holePitch: 1, holeDiameter: -1 },
        minimum: 0,
        reason: "Two neighbouring holes do not meet.",
      },
    );
  return declareRacket(
    withReference<Dimension>(
      {
        family: "racket",
        units: RACKET_UNITS,
        seed,
        fixed: params,
        laws,
        limits: {
          ...authoredLimits<Dimension>(
            RACKET_UNITS,
            Object.fromEntries(
              Object.keys(laws).map((key) => [key, `The racket has a ${key}.`]),
            ),
          ),
          ...referenced(kind),
        },
        constraints,
        choices: {
          kind: {
            value: kind,
            options: {
              tennis: option("tennis", params),
              badminton: option("badminton", params),
              squash: option("squash", params),
              tableTennis: option("tableTennis", params),
              padel: option("padel", params),
            },
          },
          // A bat's blade runs into its handle without a throat.
          ...(shape.type === "blade" && params.throat !== undefined
            ? { throat: { value: params.throat, options: { none: {} } } }
            : {}),
        },
      },
      RACKET_REFERENCE[kind],
    ),
    params,
  );
}

/** The handle's width and girth, by a kind's maker or the racket's author. */
const gripOf = (kind: Kind, params: AutoMovieArchetypeRacket.IParams) =>
  roundSize<Dimension>(
    "gripDiameter",
    "gripCircumference",
    RACKET_UNITS,
    params,
    params.model === "specimen" ? {} : { bands: RACKET_BANDS[kind] },
  );

/** The rules' and the angle's limits of what the reference gives a kind. */
function referenced(kind: Kind): Limits {
  const limits: Limits = {
    shoulderAngle: {
      required: true,
      minimum: 0,
      maximum: 90,
      open: "both",
      unit: "degrees",
      source: "The head leaves for its foot below its widest place.",
    },
  };
  for (const key of Object.keys(RACKET_REFERENCE[kind]) as Dimension[]) {
    const rule = RACKET_RULES[kind][key];
    if (rule !== undefined) limits[key] = rule;
  }
  return limits;
}

/**
 * One kind's sizes. Another kind's option also names what only that kind has,
 * so that a racket with a size of another sport is reported.
 */
function option(
  kind: Kind,
  params: AutoMovieArchetypeRacket.IParams,
): IAutoMovieModelOption<Dimension> {
  const active: boolean = kind === params.kind;
  const { gripDiameter, gripCircumference, ...published } = RACKET_BANDS[kind];
  const grip = gripOf(kind, params);
  const { bands, laws } = grip;
  const limits: Limits = { ...grip.limits };
  for (const key of MEASURED[kind])
    limits[key] =
      RACKET_RULES[kind][key] ??
      authoredLimit(
        RACKET_UNITS[key],
        key === "mass"
          ? "Weigh the finished racket including rubbers or strings."
          : "Measure the selected racket in metres.",
      );
  if (!active)
    for (const key of [
      ...Object.keys(RACKET_REFERENCE[kind]),
      ...Object.keys(RACKET_LAWS[kind]),
    ] as Dimension[])
      limits[key] ??= authoredLimit(
        RACKET_UNITS[key],
        `A racket of this kind has a ${key}.`,
      );
  if (Object.keys(published).length === 0) return { limits, bands, laws };
  const value = active ? params.model : undefined;
  if (kind !== "tennis")
    return {
      limits,
      bands,
      laws,
      choices: {
        model: specimenChoice<Dimension>(
          value,
          published,
          RACKET_UNITS,
          RACKET_RULES[kind],
        ),
      },
    };
  return {
    limits,
    bands,
    laws,
    choices: {
      model: {
        value: value ?? "published",
        options: {
          published: {
            bands: published,
            laws: {
              headWidth: tennisHead("across"),
              headLength: tennisHead("along"),
            },
          },
          // Its author states both axes in place of the head's area.
          specimen: {
            limits: {
              ...authoredLimits<Dimension>(RACKET_UNITS, {
                headWidth: "The specimen has a headWidth.",
                headLength: "The specimen has a headLength.",
                mass: "The specimen has a mass.",
              }),
              length: RACKET_RULES.tennis.length,
            },
          },
        },
      },
    },
  };
}

/** One axis of an elliptic head of the drawn area, as slender as the rule's. */
function tennisHead(
  axis: "across" | "along",
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  const across: boolean = axis === "across";
  return {
    function: "sqrt",
    of: {
      operator: "*",
      left: { operator: "/", left: { dimension: "headArea" }, right: Math.PI / 4 },
      right: {
        operator: "/",
        left: { dimension: across ? "ruleWidth" : "ruleLength" },
        right: { dimension: across ? "ruleLength" : "ruleWidth" },
      },
    },
  };
}
