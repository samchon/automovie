import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { roundSize } from "../authored-measures/roundSize";
import { BALL_BUILD_BANDS } from "./BALL_BUILD_BANDS";
import { BALL_BUILD_REBOUNDS } from "./BALL_BUILD_REBOUNDS";
import { BALL_BUILD_REFERENCE } from "./BALL_BUILD_REFERENCE";
import { BALL_BUILD_RULES } from "./BALL_BUILD_RULES";
import { BALL_BUILD_UNITS } from "./BALL_BUILD_UNITS";
import { BALL_BUILD_WALLS } from "./BALL_BUILD_WALLS";

/**
 * The dimensions of a ball or a puck. Every kind is offered, so a dimension only
 * another kind has is reported. The sizes are the rule's or, for a specimen, the
 * author's own.
 */
export function drawBall(
  kind: Kind,
  params: IStated,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const specimen: boolean = params.sizes === "specimen";
  const fixed: Partial<Record<Dimension, number>> = {
    ...(specimen ? {} : BALL_BUILD_REFERENCE[kind]),
    ...(BALL_BUILD_WALLS[kind] === undefined ? {} : { wall: BALL_BUILD_WALLS[kind] }),
  };
  // An author who measured round the ball leaves no reference of its width.
  if (params.circumference !== undefined) delete fixed.diameter;
  for (const key of Object.keys(BALL_BUILD_UNITS) as Dimension[])
    if (params[key] !== undefined) fixed[key] = params[key];
  return {
    family: "ball",
    units: BALL_BUILD_UNITS,
    seed,
    fixed,
    constraints: roundOf(kind, params, !specimen)?.constraints,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          (Object.keys(BALL_BUILD_BANDS) as Kind[]).map(
            (name): [string, IAutoMovieModelOption<Dimension>] => [
              name,
              option(name, params, fixed),
            ],
          ),
        ),
      },
    },
  };
}
type Kind = AutoMovieArchetypeBall.Kind;

type Dimension = AutoMovieArchetypeBall.Dimension;

/** What the author states of a ball. */
interface IStated extends Readonly<Partial<Record<Dimension, number>>> {
  readonly sizes?: "published" | "specimen";

  /** The bounce as a coefficient, which leaves no rebound to draw. */
  readonly restitution?: number;
}

/** A ball's width and girth, by its rule or its author. A puck is a disc. */
function roundOf(kind: Kind, params: IStated, published: boolean) {
  return kind === "puck"
    ? undefined
    : roundSize<Dimension>(
        "diameter",
        "circumference",
        BALL_BUILD_UNITS,
        params,
        published
          ? { bands: BALL_BUILD_BANDS[kind], limits: BALL_BUILD_RULES[kind] }
          : {},
      );
}

/** One kind's sizes from its rule or its author, its wall and its rebound. */
function option(
  kind: Kind,
  params: IStated,
  fixed: Readonly<Partial<Record<Dimension, number>>>,
): IAutoMovieModelOption<Dimension> {
  const ruled = roundOf(kind, params, true);
  const own = roundOf(kind, params, false);
  const bands: Partial<Record<Dimension, IAutoMovieModelBand>> = {
    ...BALL_BUILD_BANDS[kind],
  };
  const rules: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    ...BALL_BUILD_RULES[kind],
  };
  const rebound = params.restitution === undefined
    ? BALL_BUILD_REBOUNDS[kind]
    : undefined;
  const specimen: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  if (ruled !== undefined)
    for (const key of ["diameter", "circumference"] as const) {
      delete bands[key];
      delete rules[key];
    }
  for (
    const key of
    [...Object.keys(bands), ...Object.keys(rules)] as Dimension[]
  )
    specimen[key] =
      authoredLimit(BALL_BUILD_UNITS[key], `The specimen has a ${key}.`);
  Object.assign(specimen, own?.limits);
  return {
    // A puck is solid through and through.
    limits: kind === "puck" || fixed.wall === undefined
      ? undefined
      : authoredLimits<Dimension>(BALL_BUILD_UNITS, { wall: "A hollow ball has a wall." }),
    choices: {
      sizes: {
        value: params.sizes ?? "published",
        options: {
          published: {
            bands: {
              ...bands,
              ...ruled?.bands,
              ...(rebound === undefined ? {} : { rebound: rebound.rise }),
            },
            limits: { ...rules, ...ruled?.limits },
            laws: ruled?.laws,
          },
          // A ball of another size comes back as the rule's does until its
          // author has dropped it.
          specimen: {
            laws: own?.laws,
            ...(rebound === undefined
              ? { limits: specimen }
              : params.rebound === undefined
                ? { bands: { rebound: rebound.rise }, limits: specimen }
                : { limits: { ...specimen, rebound: authoredLimit("m", "A dropped ball comes back up.") } }),
          },
        },
      },
    },
  };
}
