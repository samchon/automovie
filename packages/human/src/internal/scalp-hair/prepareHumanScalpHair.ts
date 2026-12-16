import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_STROKES } from "../hair-material/HUMAN_HAIR_STROKES";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { emitHumanScalpHair } from "./emitHumanScalpHair";
import { writeHumanScalpGuide } from "./writeHumanScalpGuide";
import { writeHumanSweptCrop } from "./writeHumanSweptCrop";

/**
 * Snapshot the crop once per binding, shape and layout. A shaved scalp needs
 * no chart samples. The pilot comparison ends at the authored 18 mm crop,
 * with no long-hair collision, curling or drape model beyond it.
 */
export function prepareHumanScalpHair(
  surface: IHumanScalpSurface,
  hair: IAutoMovieHumanScalpHair,
  layout: IHumanScalpLayout,
): IHumanScalpHair | null {
  const length: number = hair.length;
  if (!(length >= 0 && length <= 18))
    throw new RangeError("Scalp pilot requires a length from 0 to 18 mm.");
  if (length === 0) return null;
  if (hair.style !== "crop") throw new RangeError("Expected a crop.");
  if (hair.curl !== "I") throw new RangeError("Expected curl class I.");
  if (hair.hairline !== "round")
    throw new RangeError("Expected a round hairline.");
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
    writeHumanSweptCrop(frames, surface, layout, layout.sweep, metres);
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
