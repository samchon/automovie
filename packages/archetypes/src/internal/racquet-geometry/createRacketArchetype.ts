import type {
  IAutoMovieModelBand,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { roundSize } from "../authored-measures/roundSize";
import { scaled } from "../authored-measures/scaled";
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
  // A preset can carry counts from another build. Only bind what this head uses.
  const {
    mains = sport?.mains ?? 16,
    crosses = sport?.crosses ?? 19,
    holeRings = 3,
    ...sizes
  } = params;
  const [published, figures]: readonly [Bands, Figures] =
    kind === undefined || params.model === "specimen"
      ? [{}, {}]
      : [RACKET_BANDS[kind], RACKET_MODELS[kind]];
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
    ...(build === "strung" ? {
      mains: countLimit<Dimension>(1, "Main strings run along the head."),
      crosses: countLimit<Dimension>(1, "Cross strings run across the head."),
    } : {}),
    ...(build === "core" ? {
      holeRings: countLimit<Dimension>(0, "Count whole rings from the centre hole.", MOST_COPIES),
    } : {}),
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
        terms: { headWidth: 1, rimWidth: -2, stringGauge: scaled<never>(-1, mains) },
        minimum: 0,
        reason: "The opening must accommodate all main strings.",
      },
      {
        terms: { headLength: 1, rimWidth: -2, stringGauge: scaled<never>(-1, crosses) },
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
        terms: { headWidth: 0.5, holePitch: scaled<never>(-1, holeRings), holeDiameter: -0.5 },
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
        fixed: {
          ...sizes,
          ...(build === "strung" ? { mains, crosses } : {}),
          ...(build === "core" ? { holeRings } : {}),
        },
        bands: { ...bands, ...grip.bands },
        laws: {
          ...joined?.laws,
          ...built.laws,
          ...grip.laws,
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
      flats: built.flats,
      acoustic: built.acoustic,
    },
  );
}
type Dimension = AutoMovieArchetypeRacket.Dimension;
type Bands = Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>;
type Figures = Readonly<Partial<Record<Dimension, number>>>;

type Limits = Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;
