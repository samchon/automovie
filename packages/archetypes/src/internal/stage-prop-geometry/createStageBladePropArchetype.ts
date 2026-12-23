import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { STAGE_BLADE_LAWS } from "./STAGE_BLADE_LAWS";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";
import { declareStageBladeProp } from "./declareStageBladeProp";

type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;
type Kind = AutoMovieArchetypeStageBladeProp.Kind;

const sizesOf = (kind: Kind): Dimension[] =>
  Object.keys(STAGE_BLADE_LAWS[kind]) as Dimension[];

/** What every blade needs of its sizes. */
const EVERY: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bladeWidth: 1, bladeThickness: -1 },
    minimum: 0,
    reason: "A blade is at least as wide as it is thick.",
  },
  {
    terms: { bladeWidth: 1, shoulderWidth: -1 },
    minimum: 0,
    reason: "The blade does not widen toward its shoulder.",
  },
  {
    terms: { shoulderWidth: 1, tipDiameter: -1 },
    minimum: 0,
    reason: "The blade does not widen toward its cap.",
  },
  {
    terms: { shoulder: 1, gripLength: -1, guardThickness: -1 },
    minimum: 0,
    reason: "The blade begins to narrow above its guard.",
  },
  {
    terms: { length: 1, shoulder: -1, tipDiameter: -0.5 },
    minimum: 0,
    reason: "The blade begins to narrow below its cap.",
  },
];

/** A guard that hangs round the fingers. */
const BELL: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { gripLength: 1, guardDepth: -1 },
    minimum: 0,
    reason: "The bell hangs within the handle's length.",
  },
  {
    terms: { guardWidth: 0.5, guardThickness: -1, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The bell opens round the handle.",
  },
];

const EDGE: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { edgeStart: 1, gripLength: -1, guardThickness: -1 },
    minimum: 0,
    reason: "The striking part begins above the guard.",
  },
  {
    terms: { shoulder: 1, edgeStart: -1 },
    minimum: 0,
    reason: "The striking part begins below the blade's shoulder.",
  },
];

/** The hand fits between the handle and the bow. */
const BOW: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { bowReach: 1, guardThickness: -0.5, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The knuckle bow stands off the handle.",
  },
];

/** Declare a padded blade of its kind's outline, or of its author's own sizes. */
export function createStageBladePropArchetype(
  params: AutoMovieArchetypeStageBladeProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const { guard, cuts } = STAGE_BLADE_PROFILES[kind];
  const own = sizesOf(kind);
  return declareStageBladeProp(
    {
      family: "stageBladeProp",
      units: STAGE_BLADE_UNITS,
      seed,
      fixed: params,
      laws: openLaws<Dimension>(params, STAGE_BLADE_LAWS[kind]),
      limits: {
        ...authoredLimits<Dimension>(STAGE_BLADE_UNITS, {
          length: "Authored length from the handle's end to the tip.",
          mass: "Weigh the complete padded prop.",
        }),
        ...statedLimits<Dimension>(
          params,
          STAGE_BLADE_UNITS,
          Object.fromEntries(own.map((key) => [key, `The prop has a ${key}.`])),
        ),
      },
      constraints: [
        ...EVERY,
        ...(guard === "bell" ? BELL : []),
        ...(cuts ? EDGE : []),
        ...(kind === "sabre" ? BOW : []),
      ],
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            (Object.keys(STAGE_BLADE_LAWS) as Kind[]).map((name) => [
              name,
              name === kind
                ? {}
                : {
                    limits: foreignLimits<Dimension>(
                      STAGE_BLADE_UNITS,
                      own,
                      sizesOf(name),
                      `A ${name} has it.`,
                    ),
                  },
            ]),
          ),
        },
      },
    },
    params,
  );
}
