import type { CoilBasketWriter } from "./CoilBasketWriter";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { outlineScenicContainerConstruction } from "./outlineScenicContainerConstruction";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

/**
 * Fixed stacked sections suggest a coiled body and fitted lid in the guide
 * render.
 */
export function coilBasket(
  builder: Pick<ScenicContainerConstructionShapeWriter<"top">, CoilBasketWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const shoulder: number = height * 0.22;
  const seam: number = height * 0.86;
  builder.convex(
    "foot",
    [
      ...outlineScenicContainerConstruction(width * 0.82, depth * 0.82, 0),
      ...outlineScenicContainerConstruction(width, depth, shoulder),
    ],
    undefined,
    { color: "#a87947" },
  );
  builder.convex(
    "body",
    [
      ...outlineScenicContainerConstruction(width, depth, shoulder),
      ...outlineScenicContainerConstruction(width, depth, seam),
    ],
    undefined,
    { color: "#c49a61" },
  );
  builder.convex(
    "lid",
    [
      ...outlineScenicContainerConstruction(width, depth, seam),
      ...outlineScenicContainerConstruction(width * 0.88, depth * 0.88, height),
    ],
    undefined,
    { color: "#b58a50" },
  );
  surfaceScenicContainerConstruction(
    builder,
    "top",
    height,
    width * 0.88 * Math.SQRT1_2,
    depth * 0.88 * Math.SQRT1_2,
  );
}
