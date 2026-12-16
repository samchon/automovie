import type { IAutoMovieHumanF1 } from "@automovie/interface";

/**
 * Admit the four worker replies before binding any material. Each arch emits
 * enamel then gingiva. The tongue and positive globe each occupy one slot.
 * Reassemble the interleaved material order of the serial mouth builder.
 */
export function readHumanPieceGroups(groups: unknown): {
  eye: IAutoMovieHumanF1.IPiece;
  mouth: IAutoMovieHumanF1.IPiece[];
} {
  function read(value: unknown, name: string): IAutoMovieHumanF1.IPiece {
    if (!isPiece(value, name))
      throw new Error("Invalid detached piece " + name);
    return value;
  }

  if (!Array.isArray(groups) || groups.length !== 4)
    throw new Error("Expected four detached piece groups");
  const [upper, lower, tongue, eye] = groups;
  if (
    !Array.isArray(upper) || upper.length !== 2 ||
    !Array.isArray(lower) || lower.length !== 2 ||
    !Array.isArray(tongue) || tongue.length !== 1 ||
    !Array.isArray(eye) || eye.length !== 1
  ) throw new Error("Unexpected detached piece group size");
  return {
    eye: read(eye[0], "eye.globe"),
    mouth: [
      read(upper[0], "mouth.teeth.upper"),
      read(lower[0], "mouth.teeth.lower"),
      read(upper[1], "mouth.gum.upper"),
      read(lower[1], "mouth.gum.lower"),
      read(tongue[0], "mouth.tongue"),
    ],
  };
}

/** A rejected construction can legitimately have an empty mesh and diagnostics. */
function isPiece(value: unknown, name: string): value is IAutoMovieHumanF1.IPiece {
  if (
    typeof value !== "object" || value === null ||
    !("name" in value) || value.name !== name ||
    !("positions" in value) || !Array.isArray(value.positions) ||
    !("indices" in value) || !Array.isArray(value.indices) ||
    !("diagnostics" in value) || !Array.isArray(value.diagnostics) ||
    value.positions.length % 3 !== 0 || value.indices.length % 3 !== 0
  ) return false;
  // Iteration also visits array holes in a malformed structured clone.
  for (const x of value.positions) if (!Number.isFinite(x)) return false;
  const vertices: number = value.positions.length / 3;
  for (const index of value.indices)
    if (!Number.isInteger(index) || index < 0 || index >= vertices) return false;
  for (const line of value.diagnostics) if (typeof line !== "string") return false;
  return true;
}
