import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import type { ObstacleDimension } from "./ObstacleDimension";
import { TIE_SIZES } from "./TIE_SIZES";
import { declareCrosstie } from "./declareCrosstie";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

/** Declare a timber railway crosstie of read sizes or of its author's. */
export function createCrosstieArchetype(
  params: AutoMovieArchetypeCrosstie.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCrosstie.Affordance, Dimension> {
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    mass: authoredLimit("kg", "Weigh the assembled obstacle in kilograms."),
  };
  const choices: Record<string, IAutoMovieModelChoice<Dimension>> = {
    parts: foreignSizes(fixtureDrawObstacle, [
      "height",
      "width",
      "length",
      "mass",
    ]),
  };
  // A tie of a stated section or length is its author's, none of the read ones.
  if (
    params.section === undefined &&
    (params.height !== undefined || params.width !== undefined)
  ) {
    limits.height = MEASURED;
    limits.width = MEASURED;
  } else choices.section = read(params.section, TIE_SIZES.section);
  if (params.tieLength === undefined && params.length !== undefined)
    limits.length = MEASURED;
  else choices.tieLength = read(params.tieLength, TIE_SIZES.length);
  return declareCrosstie(params, {
    family: "obstacle",
    units: fixtureDrawObstacle,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(fixtureDrawObstacle) as Dimension[]),
    limits,
    choices,
  });
}

type Dimension = ObstacleDimension;

const MEASURED = authoredLimit<Dimension>(
  "m",
  "Measure the installed component in metres.",
);

/** One of the read rows, drawn from the seed when none is named. */
function read(
  value: string | undefined,
  rows: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  >,
): IAutoMovieModelChoice<Dimension> {
  return {
    value,
    options: Object.fromEntries(
      Object.entries(rows).map(([name, figures]) => [name, { figures }]),
    ),
  };
}
