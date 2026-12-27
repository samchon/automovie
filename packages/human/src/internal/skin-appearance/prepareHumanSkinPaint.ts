import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieHumanSkinPaint,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { settleHumanValue } from "../appearance-model/settleHumanValue";
import type { IHumanSkinPattern } from "../skin-marks/IHumanSkinPattern";
import { prepareHumanSkinPattern } from "../skin-marks/prepareHumanSkinPattern";
import type { IHumanPaintLayers } from "./IHumanPaintLayers";

/**
 * Prepare opaque skin with source-over decoration. A multiplicative texture
 * cannot add red to a green base, so the decorated image carries the whole
 * value. Ordinary skin and relief alone retain the original vertex factors.
 *
 * @reference [Source over](https://www.w3.org/TR/compositing-1/#porterduffcompositingoperators_srcover)
 * @param paint Authored decorative layers, in drawing order.
 * @param surface Rest mesh before chart splitting.
 * @param tone Linear material base and factors on the unsplit mesh.
 * @param wall Triangles whose colour the eyeball supplies separately.
 * @param findings Takes every departure from the requested appearance.
 */
export function prepareHumanSkinPaint(
  paint: IAutoMovieHumanSkinPaint,
  surface: IHumanSkinPattern.ISurface,
  tone: { readonly base: readonly [number, number, number]; readonly factors: Float32Array },
  wall: Uint8Array | null,
  findings: IHumanAppearanceFinding[],
): IHumanPaintLayers {
  const { indices, closed } = surface;
  const base: IAutoMovieColor | undefined = colour(
    paint.base,
    "skin.paint.base",
  );
  const tint: IAutoMovieColor | undefined = colour(
    paint.undertone,
    "skin.paint.undertone",
  );
  const project = prepareHumanSkinPattern(surface, findings);
  const ink: { projection: IHumanSkinPattern; color: IAutoMovieColor }[] = [];
  const bumps: { projection: IHumanSkinPattern; height: number }[] = [];
  const colours: unknown[] = [];
  const heights: unknown[] = [];
  paint.patterns?.forEach((
    pattern: IAutoMovieHumanSkinPaint.IPattern,
    i: number,
  ): void => {
    const path: string = `skin.paint.patterns[${i}]`;
    const { color, reliefMm, ...shape } = pattern;
    const swatch: IAutoMovieColor | undefined = colour(color, `${path}.color`);
    // Same signed range as the height of an authored skin mark.
    const mm: number = settleHumanValue(`${path}.reliefMm`, reliefMm ?? 0, -5, 5, findings);
    if (color === undefined && mm === 0)
      findings.push({ path, reason: "A pattern without ink or relief leaves the skin unchanged." });
    const projection: IHumanSkinPattern | null = project(pattern, path);
    if (projection === null || pattern.repeat && pattern.repeat.density <= 0)
      return;
    if (swatch) {
      ink.push({ projection, color: swatch });
      colours.push([shape, swatch]);
    }
    if (mm !== 0) {
      bumps.push({ projection, height: mm / 1000 });
      heights.push([shape, mm]);
    }
  });
  return {
    ...(!base && !tint && ink.length === 0 ? {} : {
      ink: {
        token: AutoMovieGeometryCanonicalJson.canonicalize([base ?? null, tint ?? null, colours]),
        apply,
      },
    }),
    ...(bumps.length === 0 ? {} : {
      relief: {
        token: AutoMovieGeometryCanonicalJson.canonicalize(heights),
        triangles: closed.map((_: number, t: number): number =>
          Number(bumps.some(({ projection }): boolean => projection.includes(t)))),
        height(t: number, weights: readonly [number, number, number]): number {
          let sum: number = 0;
          for (const { projection, height } of bumps)
            sum += height * projection.sample(t, weights, true);
          return sum;
        },
      },
    }),
  };

  function colour(
    value: IAutoMovieColor | undefined,
    path: string,
  ): IAutoMovieColor | undefined {
    if (!value) return undefined;
    const result: IAutoMovieColor = settleHumanFields(
      path,
      value,
      {
        r: [0, 1],
        g: [0, 1],
        b: [0, 1],
        a: [0, 1],
      },
      findings,
    );
    if (
      result.hex !== null &&
      result.hex.toLowerCase() !== AutoMovieGeometryMath.linearColorToSrgbHex(result)
    )
      findings.push({ path: `${path}.hex`, reason: "The swatch disagrees with the linear channels. The channels are used." });
    return result.a === 0 ? undefined : { ...result, hex: null };
  }

  function apply(
    t: number,
    weights: readonly [number, number, number],
    rgb: [number, number, number],
  ): void {
    if (wall?.[t]) {
      rgb.fill(1);
      return;
    }
    const red: number = rgb[0];
    const green: number = rgb[1];
    const blue: number = rgb[2];
    const i: number = 3 * indices[3 * t]!;
    const j: number = 3 * indices[3 * t + 1]!;
    const k: number = 3 * indices[3 * t + 2]!;
    const { factors } = tone;
    for (let c: number = 0; c < 3; ++c)
      rgb[c] =
        tone.base[c]! * (weights[0] * factors[i +
        c]! +
        weights[1] * factors[j +
        c]! +
        weights[2] * factors[k +
        c]!);
    if (!closed[t]) {
      if (base) over(rgb, base, 1);
      if (tint) over(rgb, tint, 1);
    }
    rgb[0] *= red;
    rgb[1] *= green;
    rgb[2] *= blue;
    for (const { projection, color } of ink)
      over(rgb, color, projection.sample(t, weights, false));
  }
}

function over(
  rgb: [number, number, number],
  color: IAutoMovieColor,
  share: number,
): void {
  const alpha: number = (color.a ?? 1) * share;
  rgb[0] += alpha * (color.r - rgb[0]);
  rgb[1] += alpha * (color.g - rgb[1]);
  rgb[2] += alpha * (color.b - rgb[2]);
}
