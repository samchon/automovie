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
 * A texture samples its image over the colour and cuts away what falls below its
 * alpha cutoff, as glTF 2.0's `MASK` alpha mode does.
 *
 * @throws {Error} If the swatch, opacity, metallic, roughness or cutoff is
 *   none, or a textured part is not opaque.
 */
export function paintModelPart(
  part: Pick<
    IAutoMovieModelElement,
    "color" | "opacity" | "roughness" | "texture"
  > & {
    readonly metallic?: number;
  } &
    Pick<IAutoMovieModelLine, "color">,
  thin: boolean = false,
  decal: boolean = false,
): IAutoMovieMaterial {
  const { color = NEUTRAL, opacity = 1, metallic = 0, roughness, texture } = part;
  const cutoff: number | undefined =
    texture === undefined ? undefined : (texture.cutoff ?? CUTOFF);
  for (const [name, value] of [
    ["opacity", opacity],
    ["metallic", metallic],
    ["roughness", roughness ?? ROUGHNESS],
    ["cutoff", cutoff ?? CUTOFF],
  ] as const)
    if (!(value >= 0 && value <= 1))
      throw new Error(`its ${name} of ${value} lies outside 0 to 1`);
  if (texture !== undefined && opacity !== 1)
    throw new Error(
      `its texture cuts its faces away, so it takes no opacity of ${opacity}`,
    );
  const clear: string =
    opacity === 1 ? "" : opacity === 0 ? "-clear" : `-alpha${opacity}`;
  const map: string =
    texture === undefined ? "" : `-map-${texture.image}-cut${cutoff}`;
  return {
    id: `flat-${color.slice(1).toLowerCase()}${clear}${map}${metallic === 0 ? "" : `-metal${metallic}`}${roughness === undefined ? "" : `-rough${roughness}`}${thin ? "-thin" : ""}${decal ? "-decal" : ""}`,
    name: null,
    baseColor: srgbHexToLinearColor(color),
    metallic,
    roughness: roughness ?? ROUGHNESS,
    emissive: null,
    opacity,
    ...(opacity === 1 ? {} : { alphaMode: "blend" }),
    ...(texture === undefined
      ? {}
      : { alphaMode: "mask", alphaCutoff: cutoff }),
    ...(thin ? { doubleSided: true } : {}),
    ...(decal ? { decal: true } : {}),
    baseColorTexture: texture === undefined ? null : texture.image,
  };
}

/** glTF 2.0's default `alphaCutoff`. */
const CUTOFF: number = 0.5;

/** A mid grey, for a part whose family states no swatch. */
const NEUTRAL: string = "#9a9a9a";

/** Roughness of a part whose family states none. */
const ROUGHNESS: number = 0.8;
