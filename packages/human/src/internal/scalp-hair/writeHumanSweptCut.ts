import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpCutRoot } from "./IHumanScalpCutRoot";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import { orientHumanShortCut } from "./orientHumanShortCut";
import { writeHumanScalpGuide } from "./writeHumanScalpGuide";

/**
 * Stratify by solid angle. The integral of sin(polar) between the pole
 * and the local boundary b is 1-cos(b). Midpoint quadrature supplies
 * the azimuth marginal. Invert the conditional polar integral exactly.
 * This gives equal area on a sphere, not on an arbitrary generated head.
 *
 * A golden-angle sequence separates neighbouring radial strata. Other
 * irrational rotations vary tilt and bearing without consuming a random
 * stream or resampling the skin. At the pole the meridian is undefined,
 * so the crop turns the inner third of the styled cap into a forward
 * sweep. The short cut instead combs its top back from a side parting and
 * tapers each root's length toward the nape and sides. Root sites stay
 * identical across styles and lengths, so only the guide frames change.
 */
export function writeHumanSweptCut(
  frames: Float64Array,
  surface: IHumanScalpSurface,
  layout: IHumanScalpLayout,
  sweep: NonNullable<IHumanScalpLayout["sweep"]>,
  length: number,
  style: "crop" | "short",
): void {
  const { sectors, rise }: IHumanScalpLayout = layout;
  const width: number = layout.width / (sweep.bundles ?? 1);
  const { boundary, minimumRise, turn, spread }: typeof sweep = sweep;
  if (!(minimumRise > 0 && minimumRise <= rise &&
        Number.isFinite(turn) && spread >= 0 && spread <= Math.PI))
    throw new RangeError("Invalid scalp flow angles.");
  function extent(a: number): number {
    const b: number = boundary(a);
    if (!(b > 0 && b < Math.PI))
      throw new RangeError("Expected a finite scalp boundary within the poles.");
    return b;
  }
  const step: number = 2 * Math.PI / sectors;
  const cumulative: Float64Array = new Float64Array(sectors + 1);
  for (let j: number = 0; j < sectors; ++j) {
    const half: number = Math.sin(extent((j + 0.5) * step) / 2);
    cumulative[j + 1] = cumulative[j] + half * half;
    if (!(cumulative[j + 1] > cumulative[j]))
      throw new RangeError("Unresolvable scalp solid angle.");
  }

  const count: number = frames.length / 12;
  const golden: number = (Math.sqrt(5) - 1) / 2;
  for (let i: number = 0; i < count; ++i) {
    const u: number = ((i * golden) % 1) * cumulative[sectors];
    let lo: number = 0;
    let hi: number = sectors;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >>> 1;
      if (cumulative[mid] > u) hi = mid;
      else lo = mid;
    }
    const azimuth: number = step * (lo + (u - cumulative[lo]) / (cumulative[hi] - cumulative[lo]));
    const limit: number = extent(azimuth);
    const polar: number = 2 * Math.asin(Math.sqrt((i + 0.5) / count) * Math.sin(limit / 2));
    const radius: number = polar / limit;
    const sample: IHumanScalpSample = surface.sample(azimuth, 1 - radius);
    const n: AutoMovieVector3Tuple = sample.normal;
    const root: IHumanScalpCutRoot = style === "short"
      ? orientHumanShortCut(azimuth, radius, polar, n, sample.tangent)
      : { tangent: sample.tangent, factor: 1 };
    const angle: number = turn + spread * (2 * ((i * Math.sqrt(3)) % 1) - 1);
    const rotated: AutoMovieVector3Tuple = Vector.combine([
      [Math.cos(angle), root.tangent], [Math.sin(angle), Vector.cross(n, root.tangent)],
    ]);
    // Growth follows minus tangent. Project the negative anterior axis
    // into the current plane and retain the meridian at a cancellation.
    let tangent: AutoMovieVector3Tuple = rotated;
    if (style === "crop" && radius < 1 / 3) {
      const comb: AutoMovieVector3Tuple | null = Vector.unit(Vector.sub(
        Vector.scale(n, n[0]), [1, 0, 0],
      ));
      if (comb !== null)
        tangent = Vector.unit(Vector.combine([
          [3 * radius, rotated], [1 - 3 * radius, comb],
        ])) ?? rotated;
    }
    const tilt: number = minimumRise + (rise - minimumRise) * ((i * Math.SQRT2) % 1);
    writeHumanScalpGuide(
      frames, 12 * i, { position: sample.position, normal: n, tangent },
      width, length * root.factor, Math.sin(tilt), Math.cos(tilt),
    );
  }
}
