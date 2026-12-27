import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { roundSize } from "../authored-measures/roundSize";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_REBOUNDS } from "./BALL_BUILD_REBOUNDS";
import { BALL_BUILD_REFERENCE } from "./BALL_BUILD_REFERENCE";
import { BALL_BUILD_RULES } from "./BALL_BUILD_RULES";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";

/**
 * The sizes that a ball of one form has, from the rule of its sport or from its
 * author. A size of a part it lacks, such as the girth of a disc, is reported.
 */
export function drawBall(
  form: AutoMovieArchetypeBall.IForm,
  params: AutoMovieArchetypeBall.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // The author's own ball has no rule, and one without a sport none to follow.
  const sport = params.sizes === "specimen" ? undefined : params.kind;
  const rebound = params.kind === undefined || params.restitution !== undefined
    ? undefined
    : BALL_BUILD_REBOUNDS[params.kind];
  const fixed: Partial<Record<Dimension, number>> = {
    ...(sport === undefined ? {} : BALL_BUILD_REFERENCE[sport]),
    ...(form.wall === undefined ? {} : { wall: form.wall }),
  };
  // An author who measured round the ball leaves no reference of its width.
  if (params.circumference !== undefined) delete fixed.diameter;
  for (const key of Object.keys(BALL_BUILD_UNITS) as Dimension[])
    if (params[key] !== undefined) fixed[key] = params[key];

  const ranges: Bands = sport === undefined ? {} : BALL_BUILD_BANDS[sport];
  const bounds: Limits = sport === undefined
    ? {}
    : (BALL_BUILD_RULES[sport] ?? {});
  const { diameter, circumference, ...bands } = ranges;
  const { diameter: narrow, ...rules } = bounds;
  const round = roundSize<Dimension>(
    "diameter",
    "circumference",
    BALL_BUILD_UNITS,
    params,
    {
      bands: { diameter, circumference },
      limits: { diameter: narrow },
    },
  );
  const disc: boolean = form.shape === "disc";
  const own: Dimension[] = ["diameter", "mass"];
  if (!disc) own.push("circumference");
  if (form.shape !== "sphere") own.push("length");
  if (form.hollow === true) own.push("wall");
  if (rebound !== undefined) own.push("rebound");

  const limits: Limits = {
    ...(disc ? {} : round.limits),
    ...rules,
  };
  const drawn: Bands = {
    ...(disc ? { diameter } : round.bands),
    ...bands,
    ...(rebound === undefined ? {} : { rebound: rebound.rise }),
  };
  // A thin shell states no wall, and a girth and a width state each other.
  for (const key of own)
    if (
      key !== "circumference" &&
      (key !== "diameter" ||
      disc) &&
      (key !== "wall" ||
      fixed.wall !== undefined)
    )
      limits[key] ??= authoredLimit(BALL_BUILD_UNITS[key], REASONS[key]);
  return {
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed,
    bands: drawn,
    limits,
    laws: disc ? undefined : round.laws,
    constraints: disc ? undefined : round.constraints,
    choices: { parts: foreignSizes<Dimension>(BALL_BUILD_UNITS, own) },
  };
}

type Dimension = AutoMovieArchetypeBall.Dimension;
type Bands = Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** Why each size is above zero. */
const REASONS: Readonly<Record<Dimension, string>> = {
  diameter: "The ball has a diameter.",
  circumference: "The ball has a circumference.",
  length: "The ball has a length.",
  mass: "The ball has a mass.",
  wall: "A hollow ball has a wall.",
  rebound: "A dropped ball comes back up.",
};
