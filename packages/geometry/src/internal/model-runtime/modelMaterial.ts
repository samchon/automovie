import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModelElement,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { readSrgbSwatch } from "../color-transfer/srgbColor/readSrgbSwatch";
import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import type { ModelIssues } from "./ModelIssues";

/**
 * Publish a part's look, taking what the part leaves out from its surface's material. A
 * share outside 0 and 1 is told and drawn as the nearer of them. A material or an image
 * that does not exist is told, and the part keeps the look of its own fields.
 */
export function modelMaterial(
  element: Omit<IAutoMovieModelElement, "shape"> & { readonly metallic?: number },
  materials: IAutoMovieMaterial[],
  { materialIds: ids, imageIds: images, stated }: {
    readonly materialIds: Set<string>; readonly imageIds: ReadonlySet<string>; readonly stated: ReadonlySet<string>;
  },
  issues: ModelIssues, path: readonly (string | number)[], look?: IAutoMovieModelSubstance.IAppearance,
): string {
  // The look of another part is in the materials too, but nobody stated it under that name.
  if (element.material !== undefined && stated.has(element.material)) {
    if (element.texture) issues.tell("model.assembly", "unsupported", [...path, "texture"],
      `Invalid embedded image or alpha cutoff on ${element.id}`, element.texture.image);
    return element.material;
  }
  if (element.material !== undefined)
    issues.tell("model.assembly", "reference", [...path, "material"], `Missing material ${element.material}`, element.material);
  let texture = element.texture;
  if (texture && !images.has(texture.image)) {
    issues.tell(
      "model.assembly",
      "reference",
      [...path, "texture", "image"],
      `Invalid embedded image or alpha cutoff on ${element.id}`,
      texture.image,
    );
    texture = undefined;
  }
  let opacity: number = share("opacity", element.opacity ?? 1);
  if (texture && opacity !== 1) {
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "opacity"],
      `Invalid embedded image or alpha cutoff on ${element.id}`,
      opacity,
    );
    opacity = 1;
  }
  const roughness: number = share(
    "roughness",
    element.roughness ?? look?.roughness ?? UNSTATED_LOOK.roughness,
  );
  const metallic = element.metallic === undefined
    ? share("surface", look?.metallic ?? 0)
    : share("metallic", element.metallic);
  let id: string = element.id;
  while (ids.has(id)) id = "#" + id;
  ids.add(id);
  // The base colour multiplies an image, so one without a colour keeps its own.
  const blank: string = texture ? "#ffffff" : UNSTATED_LOOK.color;
  const swatch: string = element.color ?? look?.color ?? blank;
  let baseColor: IAutoMovieColor | null = readSrgbSwatch(swatch);
  if (baseColor === null) {
    issues.tell("model.assembly", "range", [...path, "color"],
      `Expected a six-digit #RRGGBB color for ${element.id}`, swatch);
    baseColor = srgbHexToLinearColor(blank);
  }
  materials.push({
    id, name: element.id, baseColor,
    metallic, roughness, emissive: null, opacity,
    baseColorTexture: texture?.image ?? null,
    ...(texture ? { alphaMode: "mask" as const, alphaCutoff: share("texture", texture.cutoff ?? 0.5,
      `Invalid embedded image or alpha cutoff on ${element.id}`) }
      : opacity < 1 ? { alphaMode: "blend" as const } : {}),
  });
  return id;

  function share(
    field: string,
    value: number,
    reason: string = `Invalid appearance for ${element.id}`,
  ): number {
    if (value >= 0 && value <= 1) return value;
    issues.tell("model.assembly", "range", [...path, field], reason, value);
    return Math.max(0, Math.min(1, value));
  }
}
