import type { IAutoMovieVector3 } from "@automovie/interface";

import type { FishBasketWriter } from "./FishBasketWriter";
import { SCENIC_CONTAINER_CONSTRUCTION_OCTAGON } from "./SCENIC_CONTAINER_CONSTRUCTION_OCTAGON";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { outlineScenicContainerConstruction } from "./outlineScenicContainerConstruction";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

/**
 * Willow-colored panels widen toward the rim while leaving the open interior
 * clear.
 */
export function fishBasket(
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
  const rim: IAutoMovieVector3[] = outlineScenicContainerConstruction(
    width,
    depth,
    height,
  );
  const innerRim: IAutoMovieVector3[] = outlineScenicContainerConstruction(
    width * insideScale,
    depth * insideScale,
    height,
  );

  builder.convex(
    "floor",
    [
      ...outlineScenicContainerConstruction(width * baseScale, depth * baseScale, 0),
      ...bottom,
    ],
    undefined,
    { color: "#806342" },
  );
  for (
    let index: number = 0;
    index < SCENIC_CONTAINER_CONSTRUCTION_OCTAGON.length;
    index++
  ) {
    const next: number = (index +
      1) %
      SCENIC_CONTAINER_CONSTRUCTION_OCTAGON.length;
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
