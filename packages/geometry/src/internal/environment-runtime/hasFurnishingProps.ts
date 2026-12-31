import type { IEnvironmentInput } from "./IEnvironmentInput";

/** Whether a furnishing names a piece as a prop, whose relations are read over the whole. */
export function hasFurnishingProps(content: IEnvironmentInput["source"]["entries"][number]["content"]): boolean {
  return content.type === "furnishing" && Boolean(content.pieces?.some((piece) => piece.prop) ||
    content.rows?.some((row) => row.pieces.some((piece) => piece.prop)));
}
