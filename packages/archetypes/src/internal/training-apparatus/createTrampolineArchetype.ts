import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { TRAMPOLINE_BANDS } from "./TRAMPOLINE_BANDS";
import { TRAMPOLINE_UNITS } from "./TRAMPOLINE_UNITS";
import { declareTrampoline } from "./declareTrampoline";

/** Estimated springs of a trampoline whose author states none. */
const AUTHORED_SPRINGS: Required<AutoMovieArchetypeTrampoline.ISprings> = {
  side: 24,
  end: 12,
  radius: 0.006,
};

/** Declare a trampoline. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const { location, id, colors, springs, cloth, ...fixed } = params;
  return declareTrampoline(
    {
      family: "trampoline",
      units: TRAMPOLINE_UNITS,
      seed,
      fixed,
      limits: {
        railRadius: {
          required: true,
          minimum: 0,
          maximum: "margin",
          open: "both",
          unit: "m",
          source: "The frame's round rails have a thickness.",
        },
        bedThickness: {
          required: true,
          minimum: 0,
          maximum: "height",
          open: "both",
          unit: "m",
          source: "The bed hangs clear of the floor.",
        },
        mass: authoredLimit("kg", "The trampoline has a weight."),
        dip: authoredLimit("m", "The bed goes down under a jumper."),
      },
      bands: TRAMPOLINE_BANDS,
      laws: {
        dip: difference(
          quantity<AutoMovieArchetypeTrampoline.Dimension>("height"),
          quantity("bedThickness"),
        ),
      },
      constraints: [
        {
          terms: { margin: 1, railRadius: -2 },
          minimum: 0,
          reason: "The rail is thinner than the frame's margin round the bed.",
        },
        {
          terms: { dip: 1, bedThickness: 1, height: -1 },
          maximum: 0,
          reason: "The bed goes no lower than the floor.",
        },
      ],
    },
    {
      location,
      id,
      colors,
      springs: { ...AUTHORED_SPRINGS, ...springs },
      cloth,
    },
  );
}
