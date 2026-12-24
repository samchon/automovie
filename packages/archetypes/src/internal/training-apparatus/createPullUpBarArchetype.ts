import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";
import { declarePullUpBar } from "./declarePullUpBar";

/** Declare a gym's pull-up bar or gymnastics' horizontal bar. */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePullUpBar.Affordance, Dimension> {
  const {
    height, top, length, diameter, upright, mass, plate, plateThickness = PLATE_THICKNESS,
    guySpan, guyDepth, guyDiameter, sag,
  } = params;
  const bands = PULL_UP_BAR_BANDS[params.kind];
  const guyed = [guySpan ?? bands.guySpan, guyDepth ?? bands.guyDepth, guyDiameter ?? bands.guyDiameter]
    .some((one) => one !== undefined);
  // A norm measures the bar's upper edge. An author may state its axis instead.
  const edged = top !== undefined ||
    (height === undefined &&
    bands.top !== undefined);
  const published = statedOrPublished<Dimension>(
    { ...bands, ...(edged ? {} : { top: undefined }) },
    PULL_UP_BAR_UNITS,
    params,
  );
  /** Why the author states a size, or nothing where a norm gives it. */
  const unlessNormed = (
    dimension: Dimension,
    reason: string,
  ): string | undefined =>
    bands[dimension] === undefined ? reason : undefined;
  return declarePullUpBar({
    family: "pullUpBar",
    units: PULL_UP_BAR_UNITS,
    seed,
    fixed: {
      height, top, length, diameter, upright, mass, plate, plateThickness, guySpan, guyDepth, guyDiameter, sag,
    },
    bands: published.bands,
    limits: {
      ...published.limits,
      ...authoredLimits<Dimension>(PULL_UP_BAR_UNITS, {
        upright: "A post is a round bar.",
        mass: "The assembly is weighed.",
        plateThickness: "A post stands on a floor plate.",
        length: unlessNormed("length", "The posts stand apart."),
        diameter: unlessNormed("diameter", "A hand closes round the bar."),
        ...(edged ? {} : { height: "The bar hangs over the floor." }),
        ...(plate === undefined ? {} : { plate: "A floor plate spreads the load." }),
        ...(sag === undefined ? {} : { sag: "The bar gives under its load." }),
        ...(guyed
          ? {
              guySpan: unlessNormed("guySpan", "The floor anchors stand apart along the bar."),
              guyDepth: unlessNormed("guyDepth", "The floor anchors stand ahead of the bar and behind it."),
              guyDiameter: unlessNormed("guyDiameter", "A guy is a round cable."),
            }
          : {}),
      }),
    },
    laws: {
      ...(plate === undefined ? { plate: scaled(PLATE_RADII, quantity<Dimension>("upright")) } : {}),
      ...(edged
        ? { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("diameter"))) }
        : {}),
    },
    choices: { kind: { value: params.kind, options: { gym: {}, horizontalBar: {} } } },
  }, params, guyed, sag !== undefined || bands.sag !== undefined);
}

type Dimension = AutoMovieArchetypePullUpBar.Dimension;

/** Authored thickness of the floor plates whose author states none, metres. */
const PLATE_THICKNESS: number = 0.01;

/** Authored side of a floor plate whose author states none, in post radii. */
const PLATE_RADII: number = 4;
