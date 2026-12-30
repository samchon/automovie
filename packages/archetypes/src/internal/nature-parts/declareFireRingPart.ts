import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FIRE_RING_BANDS } from "../outdoor-structures/FIRE_RING_BANDS";
import { FIRE_RING_COLORS } from "../outdoor-structures/FIRE_RING_COLORS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";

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
  const half = plates === undefined ? undefined : { operator: "/", left: 180, right: plates } as const;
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
              ...(half !== undefined
                ? {
                    segments: plates,
                    arc: { from: difference(90, half), to: difference(450, half) },
                    radii: "face" as const,
                  }
                : {}),
            },
            material: input.material ?? "steel",
            color: input.color ?? FIRE_RING_COLORS.wall,
            weight: { type: "allocated" },
            drawing: input.drawing ?? ROUND_DRESSES.easedRing,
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
