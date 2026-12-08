import type { IScreenRelation } from "./IScreenRelation";

/**
 * A screen relation in finding prose, such as `screen-left/above`.
 */
export function screenRelation(direction: IScreenRelation): string {
  return [
    direction.horizontal === 0
      ? "screen-center"
      : `screen-${direction.horizontal > 0 ? "right" : "left"}`,
    direction.vertical === 0
      ? "level"
      : direction.vertical > 0
        ? "above"
        : "below",
  ].join("/");
}
