import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_STROKES } from "../hair-material/HUMAN_HAIR_STROKES";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { emitHumanScalpHair } from "./emitHumanScalpHair";
import { isHumanHairDraped } from "./isHumanHairDraped";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { prepareHumanDrapedHair } from "./prepareHumanDrapedHair";
import { writeHumanScalpGuide } from "./writeHumanScalpGuide";
import { writeHumanSweptCut } from "./writeHumanSweptCut";

/**
 * Snapshot one cut once per binding, shape and layout. A shaved scalp needs
 * no chart samples. A straight crop or short cut to 18 mm, the pilot's
 * measured coverage, stays planar along the local tangent plane. Every other
 * cut bends over the head: pass its cranium to drape it.
 * Refuse every unsupported field together, in field order, before any
 * surface query. Only the swept layout styles a short or draped cut.
 *
 * @param surface Skin inside the hairline.
 * @param hair Authored cut.
 * @param layout Sampling and styling of the cut.
 * @param cranium Reader of the head that draped guides stay outside, called
 *   only for a draped cut.
 */
export function prepareHumanScalpHair(
  surface: IHumanScalpSurface,
  hair: IAutoMovieHumanScalpHair,
  layout: IHumanScalpLayout,
  cranium?: () => IHumanHairCranium,
): IHumanScalpHair | null {
  const refusals: string[] = listHumanScalpHairRefusals(hair);
  if (refusals.length !== 0) throw new RangeError(refusals.join(" "));
  const length: number = hair.length;
  if (length === 0) return null;
  const draped: boolean = isHumanHairDraped(hair);
  const style: "crop" | "short" = hair.style === "short" ? "short" : "crop";
  if (style === "short" && layout.sweep === undefined)
    throw new RangeError("A short cut needs a swept layout.");
  if (draped && (layout.sweep === undefined || cranium === undefined))
    throw new RangeError("A draped cut needs a swept layout and its head.");
  const { rings, sectors, width, rise }: IHumanScalpLayout = layout;
  if (!Number.isSafeInteger(rings) || rings < 1)
    throw new RangeError("Expected a positive ring count.");
  if (!Number.isSafeInteger(sectors) || sectors < 3)
    throw new RangeError("Expected at least three sectors.");
  if (!(width > 0 && Number.isFinite(width)))
    throw new RangeError("Expected a positive finite bundle width.");
  if (!(rise > 0 && rise < Math.PI / 2))
    throw new RangeError("Expected an acute exit angle.");

  // Bound both representations by one uint16 draw, excluding the restart
  // index. Even a malicious ring count fails within the same work budget.
  const limit: number = Math.floor(
    65535 / Math.max(4, 3 * HUMAN_HAIR_STROKES.length),
  );
  // Derived from concentric rings on the polar parameter disk. Taper the
  // count with radius, retaining a triangle round each nonzero parallel.
  if (3 * rings + 1 > limit || sectors + 1 > limit)
    throw new RangeError("Scalp guide budget exceeded.");
  const counts: Uint16Array = new Uint16Array(rings + 1);
  counts[rings] = 1;
  let guides: number = 1;
  for (let row: number = 0; row < rings; ++row) {
    counts[row] = Math.max(3, Math.round((sectors * (rings - row)) / rings));
    guides += counts[row];
    if (guides > limit) throw new RangeError("Scalp guide budget exceeded.");
  }

  if (draped)
    return prepareHumanDrapedHair(surface, cranium!(), hair, {
      count: guides, sectors, width, boundary: layout.sweep!.boundary,
    });
  const generation: object = surface.generation;
  const metres: number = length / 1000;
  const bundles: 1 | 3 = layout.sweep?.bundles ?? 1;
  if (bundles !== 1 && bundles !== 3)
    throw new RangeError("Expected one strip or three atlas subdivisions.");
  // Each subdivision takes a disjoint set of strokes. Direct vertex
  // count is constant and three quads still fit inside that budget.
  guides *= bundles;
  const frames: Float64Array = new Float64Array(12 * guides);
  let offset: number = 0;
  if (layout.sweep !== undefined)
    writeHumanSweptCut(frames, surface, layout, layout.sweep, metres, style);
  else for (let row: number = 0; row <= rings; ++row) {
    const fraction: number = row / rings;
    const size: number = counts[row];
    // Linear rotation from authored rise to the unique normal direction.
    // The meridional component vanishes exactly at the polar singularity.
    const angle: number = (1 - fraction) * (Math.PI / 2 - rise);
    const radial: number = Math.cos(angle);
    const outward: number = Math.sin(angle);
    // Alternate half-cell phases on the periodic domain. Never repeat 2π.
    const phase: number = row === rings ? 0 : (row % 2) / 2;
    for (let i: number = 0; i < size; ++i) {
      writeHumanScalpGuide(
        frames,
        offset,
        surface.sample((2 * Math.PI * (i + phase)) / size, fraction),
        width,
        metres,
        radial,
        outward,
      );
      offset += 12;
    }
  }
  function checkBinding(): void {
    if (surface.generation !== generation)
      throw new Error("Stale scalp generation.");
  }
  checkBinding();
  return {
    generation,
    guides,
    create(representation: "cards" | "direct"): IAutoMovieMesh {
      checkBinding();
      return emitHumanScalpHair(frames, representation, bundles);
    },
  };
}
