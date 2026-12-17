import { AutoMovieCoreSolidVector as Vector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpCutRoot } from "./IHumanScalpCutRoot";
import type { IHumanScalpLayout } from "./IHumanScalpLayout";
import type { IHumanScalpSite } from "./IHumanScalpSite";
import { orientHumanShortCut } from "./orientHumanShortCut";
import { visitHumanScalpSites } from "./visitHumanScalpSites";
import { writeHumanScalpGuide } from "./writeHumanScalpGuide";

/**
 * Style the straight cards of one cut over the shared root sites.
 *
 * Irrational rotations vary tilt and bearing without consuming a random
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
  visitHumanScalpSites(surface, frames.length / 12, sectors, boundary, (
    site: IHumanScalpSite,
    i: number,
  ): void => {
    const { azimuth, polar, radius, sample }: IHumanScalpSite = site;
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
  });
}
