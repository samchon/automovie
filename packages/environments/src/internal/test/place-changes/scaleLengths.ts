import { rewriteData } from "./rewriteData";

/** Scale every length of a declaration and leave its turns, angles, masses and counts. */
export function scaleLengths<T>(value: T, factor: number): T {
  return rewriteData(value, (node, path) => {
    const [key, owner] = [path.at(-1)!, path.at(-2)!];
    return typeof node === "number" &&
      !TURNS.has(owner) &&
      (LENGTHS.has(key) || owner === "xyz")
      ? node * factor
      : node;
  });
}

/** The fields of a place and of a part that state a length. */
const LENGTHS: ReadonlySet<string> = new Set([
  "x",
  "y",
  "z",
  "width",
  "depth",
  "height",
  "radius",
  "thickness",
  "wallThickness",
  "slabThickness",
  "elevation",
  "sill",
  "offset",
  "gap",
  "minimumGap",
  "aisle",
]);

/** The fields whose `x`, `y` and `z` state a turn or a direction. */
const TURNS: ReadonlySet<string> = new Set(["turn", "rotation", "direction"]);
