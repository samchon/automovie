import type {
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { roundSize } from "../authored-measures/roundSize";
import { withReference } from "../authored-measures/withReference";
import { RACKET_BANDS } from "./RACKET_BANDS";
import { RACKET_BUILDS } from "./RACKET_BUILDS";
import { RACKET_MODELS } from "./RACKET_MODELS";
import { RACKET_REFERENCE } from "./RACKET_REFERENCE";
import { RACKET_RULES } from "./RACKET_RULES";
import { RACKET_SPORTS } from "./RACKET_SPORTS";
import { RACKET_THROATS } from "./RACKET_THROATS";
import { RACKET_UNITS } from "./RACKET_UNITS";
import { declareRacket } from "./declareRacket";

/** Declare a racket or a bat, by its sport or by its build. */
export function createRacketArchetype(
  params: AutoMovieArchetypeRacket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRacket.Affordance, Dimension> {
  const { kind } = params;
  const sport = kind === undefined ? undefined : RACKET_SPORTS[kind];
  const build = params.build ?? sport?.build ?? "strung";
  const built = RACKET_BUILDS[build];
  const throat =
    built.throat === undefined
      ? undefined
      : (params.throat ?? sport?.throat ?? built.throat);
  const joined = throat === undefined ? undefined : RACKET_THROATS[throat];
  const mains = params.mains ?? sport?.mains ?? 16;
  const crosses = params.crosses ?? sport?.crosses ?? 19;
  const holeRings = params.holeRings ?? 3;
  const [published, figures]: readonly [Bands, Figures] =
    kind === undefined || params.model === "specimen"
      ? [{}, {}]
      : [RACKET_BANDS[kind], RACKET_MODELS[kind]];
  // A maker who publishes the head's area leaves its two axes to follow from it.
  const byArea = figures.headArea !== undefined;
  const { gripDiameter: _, gripCircumference: __, ...bands } = published;
  const grip = roundSize<Dimension>(
    "gripDiameter",
    "gripCircumference",
    RACKET_UNITS,
    params,
    { bands: published },
  );
  const parts = { ...joined?.sizes, ...built.sizes };
  const limits: Limits = {
    ...authoredLimits<Dimension>(RACKET_UNITS, {
      length: "The racket reaches from its butt to its head's top.",
      headWidth: "The head has a width.",
      headLength: "The head has a length.",
      handleLength: "A hand closes round the handle.",
      thickness: "The head has two faces.",
      mass: "Weigh the finished racket including rubbers or strings.",
      ...parts,
    }),
    ...("shoulderAngle" in parts
      ? {
          shoulderAngle: {
            required: true,
            minimum: 0,
            maximum: 90,
            open: "both",
            unit: "degrees",
            source: "The head leaves for its foot below its widest place.",
          } as const,
        }
      : {}),
    ...(kind === undefined ? {} : RACKET_RULES[kind]),
    ...grip.limits,
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    ...grip.constraints,
    ...(sport?.constraints ?? []),
  ];
  if (throat === "split")
    constraints.push({
      terms: { ...grip.across, neckRadius: -2 },
      minimum: 0,
      reason: "The neck must fit within the grip.",
    });
  if (build === "strung")
    constraints.push(
      {
        terms: { headWidth: 1, rimWidth: -2, stringGauge: -mains },
        minimum: 0,
        reason: "The opening must accommodate all main strings.",
      },
      {
        terms: { headLength: 1, rimWidth: -2, stringGauge: -crosses },
        minimum: 0,
        reason: "The opening must accommodate all cross strings.",
      },
    );
  if (build === "blade")
    constraints.push({
      terms: { thickness: 1, rubberThickness: -2 },
      minimum: 0,
      reason: "A blade lies between both rubbers.",
    });
  if (build === "core")
    constraints.push(
      {
        terms: { headWidth: 0.5, holePitch: -holeRings, holeDiameter: -0.5 },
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
        bands: { ...bands, ...grip.bands },
        laws: {
          ...joined?.laws,
          ...built.laws,
          ...grip.laws,
          ...(byArea
            ? { headWidth: ovalAxis("across"), headLength: ovalAxis("along") }
            : {}),
        },
        limits,
        constraints,
        choices: {
          parts: foreignSizes<Dimension>(RACKET_UNITS, [
            ...(Object.keys(limits) as Dimension[]),
            ...(Object.keys(bands) as Dimension[]),
            ...(Object.keys(figures) as Dimension[]),
            "gripDiameter",
            "gripCircumference",
          ]),
          // A blade runs into its handle without a throat.
          ...(throat === undefined && params.throat !== undefined
            ? { throat: { value: params.throat, options: { none: {} } } }
            : {}),
        },
      },
      {
        ...joined?.reference,
        ...built.reference,
        ...(kind === undefined ? {} : RACKET_REFERENCE[kind]),
        ...figures,
      },
    ),
    params,
    {
      name: sport?.name ?? "racket",
      build,
      throat,
      mains,
      crosses,
      holeRings,
      flats: built.flats,
      acoustic: built.acoustic,
    },
  );
}
type Dimension = AutoMovieArchetypeRacket.Dimension;
type Bands = Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>;
type Figures = Readonly<Partial<Record<Dimension, number>>>;

type Limits = Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

/** One axis of an elliptic head of the drawn area, as slender as the rule's. */
function ovalAxis(
  axis: "across" | "along",
): IAutoMovieModelDeclaration.IFunction<Dimension> {
  const across: boolean = axis === "across";
  return {
    function: "sqrt",
    of: {
      operator: "*",
      left: {
        operator: "/",
        left: { dimension: "headArea" },
        right: Math.PI / 4,
      },
      right: {
        operator: "/",
        left: { dimension: across ? "ruleWidth" : "ruleLength" },
        right: { dimension: across ? "ruleLength" : "ruleWidth" },
      },
    },
  };
}
