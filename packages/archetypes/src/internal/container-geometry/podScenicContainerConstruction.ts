import type { ScenicContainerConstructionPodWriter } from "./ScenicContainerConstructionPodWriter";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { outlineScenicContainerConstruction } from "./outlineScenicContainerConstruction";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

/**
 * A fictional faceted pod with a contrasting center shell and flat cap.
 */
export function podScenicContainerConstruction(
  builder: Pick<ScenicContainerConstructionShapeWriter<"top">, ScenicContainerConstructionPodWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const foot: number = height * 0.24;
  const shoulder: number = height * 0.72;
  const capScale: number = 0.7;
  builder.convex(
    "base",
    [
      ...outlineScenicContainerConstruction(width * 0.76, depth * 0.76, 0),
      ...outlineScenicContainerConstruction(width, depth, foot),
    ],
    undefined,
    { color: "#313c49" },
  );
  builder.convex(
    "shell",
    [
      ...outlineScenicContainerConstruction(width, depth, foot),
      ...outlineScenicContainerConstruction(width, depth, shoulder),
    ],
    undefined,
    { color: "#518287" },
  );
  builder.convex(
    "cap",
    [
      ...outlineScenicContainerConstruction(width, depth, shoulder),
      ...outlineScenicContainerConstruction(width * capScale, depth * capScale, height),
    ],
    undefined,
    { color: "#d4dbd8" },
  );
  surfaceScenicContainerConstruction(
    builder,
    "top",
    height,
    width * capScale * Math.SQRT1_2,
    depth * capScale * Math.SQRT1_2,
  );
}
