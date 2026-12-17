import type {
  IAutoMovieMaterial,
  IAutoMovieModelElement,
  IAutoMovieModelLine,
} from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";

/**
 * The flat material of a part or line, whose id states its look, so that parts
 * of one look share it.
 *
 * @param thin Whether its faces are seen from both sides, as a leaf's are.
 * @param decal Whether it is a marking drawn over a face it lies flush on, as a
 *   `sheet` may be.
 * @throws {Error} If the swatch, opacity or roughness is none.
 */
export function paintModelPart(
  part: Pick<IAutoMovieModelElement, "color" | "opacity" | "roughness"> &
    Pick<IAutoMovieModelLine, "color">,
  thin: boolean = false,
  decal: boolean = false,
): IAutoMovieMaterial {
  const { color = NEUTRAL, opacity = 1, roughness } = part;
  for (const [name, value] of [
    ["opacity", opacity],
    ["roughness", roughness ?? ROUGHNESS],
  ] as const)
    if (!(value >= 0 && value <= 1))
      throw new Error(`its ${name} of ${value} lies outside 0 to 1`);
  const clear: string =
    opacity === 1 ? "" : opacity === 0 ? "-clear" : `-alpha${opacity}`;
  return {
    id: `flat-${color.slice(1).toLowerCase()}${clear}${roughness === undefined ? "" : `-rough${roughness}`}${thin ? "-thin" : ""}${decal ? "-decal" : ""}`,
    name: null,
    baseColor: srgbHexToLinearColor(color),
    metallic: 0,
    roughness: roughness ?? ROUGHNESS,
    emissive: null,
    opacity,
    ...(opacity === 1 ? {} : { alphaMode: "blend" }),
    ...(thin ? { doubleSided: true } : {}),
    ...(decal ? { decal: true } : {}),
    baseColorTexture: null,
  };
}

/** A mid grey, for a part whose family states no swatch. */
const NEUTRAL: string = "#9a9a9a";

/** Roughness of a part whose family states none. */
const ROUGHNESS: number = 0.8;
