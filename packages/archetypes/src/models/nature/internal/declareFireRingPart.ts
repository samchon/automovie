import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { difference } from "../../../internal/authored-measures/difference";
import { scaled } from "../../../internal/authored-measures/scaled";
import { FIRE_RING_BANDS } from "../../../internal/outdoor-structures/FIRE_RING_BANDS";
import { declareStandingBodies } from "../../../internal/part-templates/declareStandingBodies";
import type { AutoMovieArchetypeFireRing } from "../AutoMovieArchetypeFireRing";

/** A steel band round a fire, one wall whether it is round or of flat plates. */
export function declareFireRingPart(
  input: AutoMovieArchetypeFireRing.IPartParams = {},
): IAutoMoviePartAssembly {
  const { plates } = input;
  const published = FIRE_RING_BANDS[input.kind ?? "campground"];
  const height = input.height ?? published.height.value;
  const wall = input.wall ?? published.wall.value;
  const outer = scaled(0.5, input.diameter ?? published.diameter.value);
  const inner = difference(outer, wall);
  // Half the turn of a plate, so that the first of them faces `+Z`.
  const half: number = 180 / (plates ?? 1);
  return declareStandingBodies({
    base: "ring",
    bodies: {
      ring: {
        solids: {
          wall: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer, inner },
                { y: height, outer, inner },
              ],
              ...(plates !== undefined
                ? {
                    segments: plates,
                    arc: { from: 90 - half, to: 450 - half },
                    radii: "face" as const,
                  }
                : {}),
            },
            material: input.material ?? "steel",
            share: 1,
            drawing: input.drawing,
          },
        },
        sites: {
          edge: {
            at: [0, height, difference(outer, scaled(0.5, wall))],
            surface: { type: "point" },
          },
          fire: { surface: { type: "round", radius: inner } },
        },
      },
    },
    totalKg: input.massKg ?? published.mass.value,
  });
}
