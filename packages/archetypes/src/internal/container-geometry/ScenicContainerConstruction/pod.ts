import type { ShapeWriter } from "./ShapeWriter";
import type { PodWriter } from "./PodWriter";
import { outline } from "./outline";
import { surface } from "./surface";

/**
 * A fictional faceted pod with a contrasting center shell and flat cap.
 */
export function pod(
  builder: Pick<ShapeWriter<"top">, PodWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const foot: number = height * 0.24;
  const shoulder: number = height * 0.72;
  const capScale: number = 0.7;
  builder.convex(
    "base",
    [...outline(width * 0.76, depth * 0.76, 0), ...outline(width, depth, foot)],
    undefined,
    { color: "#313c49" },
  );
  builder.convex(
    "shell",
    [...outline(width, depth, foot), ...outline(width, depth, shoulder)],
    undefined,
    { color: "#518287" },
  );
  builder.convex(
    "cap",
    [
      ...outline(width, depth, shoulder),
      ...outline(width * capScale, depth * capScale, height),
    ],
    undefined,
    { color: "#d4dbd8" },
  );
  surface(
    builder,
    "top",
    height,
    width * capScale * Math.SQRT1_2,
    depth * capScale * Math.SQRT1_2,
  );
}
