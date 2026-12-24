import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { PARALLEL_BARS_BANDS } from "./PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_FORMS } from "./PARALLEL_BARS_FORMS";
import { PARALLEL_BARS_UNITS } from "./PARALLEL_BARS_UNITS";
import { declareParallelBars } from "./declareParallelBars";

/** Declare gymnastics' parallel bars or a gym's dip station. */
export function createParallelBarsArchetype(
  params: AutoMovieArchetypeParallelBars.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeParallelBars.Affordance, Dimension> {
  const { id, location, kind, ...fixed } = params;
  const stated: Readonly<Partial<Record<Dimension, number>>> = fixed;
  const form = PARALLEL_BARS_FORMS[kind];
  const bands = PARALLEL_BARS_BANDS[kind];
  const published = statedOrPublished<Dimension>(
    bands,
    PARALLEL_BARS_UNITS,
    stated,
  );
  /** A norm measures the rail's upper edge; without one the author measures its axis. */
  const edged = bands.top !== undefined;
  const measured = "Measured assembly dimension.";
  const lacking = {
    limits: foreignLimits<Dimension>(
      PARALLEL_BARS_UNITS,
      [
        ...(edged ? ["top" as const] : []),
        ...(form.feet ? ["foot" as const] : []),
      ],
      ["top", "foot"],
      "Only the other apparatus has this size.",
    ),
  };
  const upright = quantity<Dimension>("upright");
  return declareParallelBars({
    family: "parallelBars",
    units: PARALLEL_BARS_UNITS,
    seed,
    fixed: stated,
    bands: published.bands,
    limits: {
      ...authoredLimits<Dimension>(PARALLEL_BARS_UNITS, {
        upright: measured, spacing: measured, mass: "Weighed apparatus.",
        ...(stated.girder === undefined ? {} : { girder: measured }),
        ...(form.feet && stated.foot !== undefined ? { foot: measured } : {}),
        ...(edged || stated.sag === undefined ? {} : { sag: "The rails give under a load." }),
        ...(edged ? {} : { length: measured, diameter: measured, height: measured, posts: measured }),
      }),
      ...published.limits,
    },
    laws: {
      ...(stated.girder === undefined ? { girder: scaled(GIRDER_RADII, upright) } : {}),
      ...(form.oval ? {} : { rise: scaled(1, quantity<Dimension>("diameter")) }),
      ...(form.feet && stated.foot === undefined ? { foot: scaled(FOOT_RADII, upright) } : {}),
      ...(edged ? { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("rise"))) } : {}),
    },
    // These rows let a post's flat head meet its round rail from below.
    constraints: [
      { terms: { posts: 1, upright: 2, length: -1 }, maximum: 0, reason: "Columns must fit under the rail." },
    ],
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          Object.keys(PARALLEL_BARS_FORMS).map((name) => [name, name === kind ? {} : lacking]),
        ),
      },
    },
  }, params, form, stated.sag !== undefined || bands.sag !== undefined);
}

type Dimension = AutoMovieArchetypeParallelBars.Dimension;
/** Authored side of a girder and length of a foot, in post radii, where none is stated. */
const GIRDER_RADII: number = 2.4;

const FOOT_RADII: number = 6;
