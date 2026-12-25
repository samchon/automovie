import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";
import { declarePullUpBar } from "./declarePullUpBar";

/** Declare a bar on two posts, whose sizes its author or a norm gives. */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePullUpBar.Affordance, Dimension> {
  const {
    height, top, length, diameter, upright, mass, plate, plateThickness = PLATE_THICKNESS,
    guySpan, guyDepth, guyDiameter, sag,
  } = params;
  const bands = PULL_UP_BAR_BANDS[params.kind ?? "gym"];
  const guyed = [guySpan ?? bands.guySpan, guyDepth ?? bands.guyDepth, guyDiameter ?? bands.guyDiameter]
    .some((one) => one !== undefined);
  // A norm measures the bar's upper edge. An author may state its axis instead.
  const edged = top !== undefined ||
    (height === undefined &&
    bands.top !== undefined);
  const sags: boolean = (sag ?? bands.sag) !== undefined;
  return declarePullUpBar({
    family: "pullUpBar",
    units: PULL_UP_BAR_UNITS,
    seed,
    fixed: {
      height, top, length, diameter, upright, mass, plate, plateThickness, guySpan, guyDepth, guyDiameter, sag,
    },
    bands: { ...bands, ...(edged ? {} : { top: undefined }) },
    limits: authoredLimits<Dimension>(PULL_UP_BAR_UNITS, {
      upright: "A post is a round bar.",
      mass: "The assembly is weighed.",
      plate: "A floor plate spreads the load.",
      plateThickness: "A post stands on a floor plate.",
      length: "The posts stand apart.",
      diameter: "A hand closes round the bar.",
      height: "The bar hangs over the floor.",
      ...(edged ? { top: "The bar's upper edge lies over the floor." } : {}),
      ...(sags ? { sag: "The bar gives under its load." } : {}),
      ...(guyed
        ? {
            guySpan: "The floor anchors stand apart along the bar.",
            guyDepth: "The floor anchors stand ahead of the bar and behind it.",
            guyDiameter: "A guy is a round cable.",
          }
        : {}),
    }),
    laws: {
      plate: scaled(PLATE_RADII, quantity<Dimension>("upright")),
      ...(edged
        ? { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("diameter"))) }
        : {}),
    },
  }, params, guyed, sags);
}

type Dimension = AutoMovieArchetypePullUpBar.Dimension;

/** Estimated thickness of the floor plates whose author states none, metres. */
const PLATE_THICKNESS: number = 0.01;

/** Estimated side of a floor plate whose author states none, in post radii. */
const PLATE_RADII: number = 4;
