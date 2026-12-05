import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import type { ScenicContainerConstructionBasketsKind } from "./ScenicContainerConstructionBasketsKind";
import type { ScenicContainerConstructionBasketsContact } from "./ScenicContainerConstructionBasketsContact";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { outlineScenicContainerConstruction } from "./outlineScenicContainerConstruction";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";
import { SCENIC_CONTAINER_CONSTRUCTION_OCTAGON } from "./SCENIC_CONTAINER_CONSTRUCTION_OCTAGON";

/**
 * Build a lidded coil basket or an open fish basket.
 */
export function basketsScenicContainerConstruction(
  kind: ScenicContainerConstructionBasketsKind,
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<ScenicContainerConstructionBasketsContact, CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<ScenicContainerConstructionBasketsContact>> =
    drawScenicContainerConstruction<ScenicContainerConstructionBasketsContact>(kind, params, seed);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  if (kind === "coilBasket") coilBasket(builder, width, depth, height);
  else fishBasket(builder, width, depth, height);
  return builder.build(mass);
}

/**
 * Fixed stacked sections suggest a coiled body and fitted lid in the guide
 * render.
 */
function coilBasket(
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
    [...outlineScenicContainerConstruction(width, depth, shoulder), ...outlineScenicContainerConstruction(width, depth, seam)],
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

/**
 * Willow-colored panels widen toward the rim while leaving the open interior
 * clear.
 */
function fishBasket(
  builder: Pick<ScenicContainerConstructionShapeWriter<"inside">, FishBasketWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const floor: number = height * 0.1;
  const baseScale: number = 0.62;
  const insideScale: number = 0.88;
  const bottom: IAutoMovieVector3[] = outlineScenicContainerConstruction(
    width * baseScale,
    depth * baseScale,
    floor,
  );
  const innerBottom: IAutoMovieVector3[] = outlineScenicContainerConstruction(
    width * baseScale * insideScale,
    depth * baseScale * insideScale,
    floor,
  );
  const rim: IAutoMovieVector3[] = outlineScenicContainerConstruction(width, depth, height);
  const innerRim: IAutoMovieVector3[] = outlineScenicContainerConstruction(
    width * insideScale,
    depth * insideScale,
    height,
  );

  builder.convex(
    "floor",
    [...outlineScenicContainerConstruction(width * baseScale, depth * baseScale, 0), ...bottom],
    undefined,
    { color: "#806342" },
  );
  for (let index: number = 0; index < SCENIC_CONTAINER_CONSTRUCTION_OCTAGON.length; index++) {
    const next: number = (index + 1) % SCENIC_CONTAINER_CONSTRUCTION_OCTAGON.length;
    builder.convex(
      `willow-panel-${index}`,
      [
        bottom[index]!,
        bottom[next]!,
        innerBottom[index]!,
        innerBottom[next]!,
        rim[index]!,
        rim[next]!,
        innerRim[index]!,
        innerRim[next]!,
      ],
      undefined,
      { color: index % 2 === 0 ? "#a68752" : "#967744" },
    );
  }
  surfaceScenicContainerConstruction(
    builder,
    "inside",
    floor,
    width * baseScale * insideScale * Math.SQRT1_2,
    depth * baseScale * insideScale * Math.SQRT1_2,
  );
}

/**
 * The builder methods coilBasket uses to add its parts and contacts.
 */
type CoilBasketWriter = "convex" | "affordance";

/**
 * The builder methods fishBasket uses to add its parts and contacts.
 */
type FishBasketWriter = "convex" | "box" | "affordance";
