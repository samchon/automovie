import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";
import { declarePullUpBar } from "./declarePullUpBar";

type Dimension = AutoMovieArchetypePullUpBar.Dimension;

/** Authored thickness of the floor plates whose author states none, metres. */
const PLATE_THICKNESS: number = 0.01;

/** Authored side of a floor plate whose author states none, in post radii. */
const PLATE_RADII: number = 4;

/** Declare a gym's pull-up bar or gymnastics' horizontal bar. */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePullUpBar.Affordance, Dimension> {
  const {
    height, top, length, diameter, upright, mass, plate, plateThickness = PLATE_THICKNESS,
    guySpan, guyDepth, guyDiameter,
  } = params;
  const gym = params.kind === "gym";
  const guyed = !gym || [guySpan, guyDepth, guyDiameter].some((one) => one !== undefined);
  // The norm measures the bar's upper edge. An author may state its axis instead.
  const byAxis = height !== undefined && top === undefined;
  const published = statedOrPublished<Dimension>(
    { ...PULL_UP_BAR_BANDS.horizontalBar, ...(byAxis ? { top: undefined } : {}) },
    PULL_UP_BAR_UNITS, params,
  );
  return declarePullUpBar({
    family: "pullUpBar",
    units: PULL_UP_BAR_UNITS,
    seed,
    fixed: {
      height, top, length, diameter, upright, mass, plate, plateThickness, guySpan, guyDepth, guyDiameter,
    },
    limits: {
      ...authoredLimits<Dimension>(PULL_UP_BAR_UNITS, {
        upright: "A post is a round bar.",
        mass: "The assembly is weighed.",
        plateThickness: "A post stands on a floor plate.",
      }),
      ...(plate === undefined ? {} : { plate: authoredLimit<Dimension>("m", "A floor plate spreads the load.") }),
    },
    laws: plate === undefined ? { plate: scaled(PLATE_RADII, quantity<Dimension>("upright")) } : {},
    // @todo The bar's end must lie wholly against its round post. It waits for geometry's
    // relation of one end of a part to another part.
    constraints: [{
      terms: { diameter: 1, upright: -2 }, maximum: 0,
      reason: "Each post must carry the full width of the bar end.",
    }],
    choices: {
      kind: {
        value: params.kind,
        options: {
          gym: {
            limits: authoredLimits<Dimension>(PULL_UP_BAR_UNITS, {
              height: "The bar hangs over the floor.",
              length: "The posts stand apart.",
              diameter: "A hand closes round the bar.",
              ...(guyed
                ? {
                    guySpan: "The floor anchors stand apart along the bar.",
                    guyDepth: "The floor anchors stand ahead of the bar and behind it.",
                    guyDiameter: "A guy is a round cable.",
                  }
                : {}),
            }),
          },
          horizontalBar: byAxis
            ? {
                bands: published.bands,
                limits: { ...published.limits, height: authoredLimit<Dimension>("m", "The bar hangs over the floor.") },
              }
            : {
                ...published,
                laws: { height: difference(quantity<Dimension>("top"), scaled(0.5, quantity<Dimension>("diameter"))) },
              },
        },
      },
    },
  }, params, guyed);
}
