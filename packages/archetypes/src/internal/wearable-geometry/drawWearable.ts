import type { IAutoMovieCompilerLocation, IAutoMovieModelDraw } from "@automovie/interface";

import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_KINDS } from "./WORN_PROP_DRAW_KINDS";
import { WORN_PROP_DRAW_UNITS } from "./WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

/** The dimensions of a watch, a hat, spectacles or a cycling helmet. */
export function drawWearable(
  kind: WornPropDrawKind,
  { location, id, kind: selector, ...fixed }: Readonly<Partial<Record<WornPropDrawDimension, number>>> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind?: WornPropDrawKind;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<WornPropDrawDimension> {
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m",
    source: "Measured wearable span.",
  } as const;
  const mass = { ...span, unit: "kg", source: "Weighed item." } as const;
  const { required, ...free } = span;
  const limits = {
    watch: {
      // A closed strap's length follows from the wrist, so no length is asked.
      depth: {
        ...(fixed.wristDiameter === undefined ? span : free),
        minimum: "caseLength",
      },
      strapWidth: { ...span, maximum: "width" }, thickness: span,
      wristDiameter: free,
      crownDiameter: { ...free, maximum: "height" },
    },
    spectacles: {
      width: { ...span, minimum: 2 * 0.05 + 0.022, source: "Two 50 mm lenses, a 22 mm bridge and the frame." },
      thickness: { ...span, maximum: "height", open: "both" }, mass,
    },
    hat: { thickness: span, mass },
    helmet: {
      width: span, depth: span, height: span, thickness: span, mass,
      holdShare: { required: true, minimum: 0.55, maximum: 0.85, unit: "", source: "Palm height on the side panel." },
    },
  } as const;
  return {
    family: "wearable",
    units: WORN_PROP_DRAW_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(WORN_PROP_DRAW_KINDS.map((name) => [
          name, { bands: WORN_PROP_DRAW_BANDS[name], limits: limits[name] },
        ])),
      },
    },
    constraints: kind === "hat" ? [
      { terms: { width: 1, depth: -1 }, minimum: 0.04, reason: "Leave a 20 mm pinch on each side of the brim." },
      { terms: { height: 1, thickness: -2 }, minimum: 0, reason: "The crown wall lies between brim and top." },
    ] : kind === "helmet" ? [
      { terms: { height: 0.15, thickness: -1 }, minimum: 0, reason: "The seat lies above the last wall station." },
    ] : [],
  };
}
