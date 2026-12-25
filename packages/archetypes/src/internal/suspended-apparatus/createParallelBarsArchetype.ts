import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PARALLEL_BARS_BANDS } from "./PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_FORMS } from "./PARALLEL_BARS_FORMS";
import { PARALLEL_BARS_UNITS } from "./PARALLEL_BARS_UNITS";
import { declareParallelBars } from "./declareParallelBars";

type Dimension = AutoMovieArchetypeParallelBars.Dimension;

/** Estimated side of a girder and length of a foot, in post radii, where none is stated. */
const GIRDER_RADII: number = 2.4;

const FOOT_RADII: number = 6;

/**
 * Declare two level bars side by side. Rails with a height of their own are oval, a
 * stated foot stands the girders apart, and a kind gives what its author leaves out.
 */
export function createParallelBarsArchetype(
  params: AutoMovieArchetypeParallelBars.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeParallelBars.Affordance, Dimension> {
  const { id: _id, location: _location, kind, rail, ...fixed } = params;
  const form = kind === undefined ? undefined : PARALLEL_BARS_FORMS[kind];
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    kind === undefined ? {} : PARALLEL_BARS_BANDS[kind];
  const oval: boolean = (fixed.rise ?? bands.rise) !== undefined;
  const feet: boolean = fixed.foot !== undefined || (form?.feet ?? false);
  const sags: boolean = (fixed.sag ?? bands.sag) !== undefined;
  // A norm measures the rail's upper edge. An author may state its axis instead.
  const edged: boolean = fixed.top !== undefined ||
    (fixed.height === undefined && bands.top !== undefined);
  const upright = quantity<Dimension>("upright");
  return declareParallelBars({
    family: "parallelBars",
    units: PARALLEL_BARS_UNITS,
    seed,
    fixed,
    bands: { ...bands, ...(edged ? {} : { top: undefined }) },
    limits: authoredLimits<Dimension>(PARALLEL_BARS_UNITS, {
      mass: "The bars have a weight.",
      upright: "A post is a round bar.",
      spacing: "The rails lie apart.",
      length: "A rail has a length.",
      diameter: "A hand closes round a rail.",
      rise: "A rail has a height.",
      height: "The rails lie over the floor.",
      posts: "The two posts of a rail stand apart.",
      girder: "The posts stand on girders.",
      ...(edged ? { top: "The rails' upper edges lie over the floor." } : {}),
      ...(feet ? { foot: "A foot reaches outward from its girder." } : {}),
      ...(sags ? { sag: "The rails give under a load." } : {}),
    }),
    laws: {
      girder: scaled(GIRDER_RADII, upright),
      ...(oval ? {} : { rise: scaled(1, quantity<Dimension>("diameter")) }),
      ...(feet ? { foot: scaled(FOOT_RADII, upright) } : {}),
      ...(edged ? { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("rise"))) } : {}),
    },
    // This row lets a post's flat head meet its round rail from below.
    constraints: [
      { terms: { posts: 1, upright: 2, length: -1 }, maximum: 0, reason: "Columns must fit under the rail." },
    ],
  }, params, {
    name: form?.name ?? "parallel bars",
    oval,
    feet,
    acoustic: rail ?? form?.acoustic ?? "metal",
  }, sags);
}
