import type { IHeldModel } from "./IHeldModel";

/** List the eight unknowns of the movement of a piece over what bears it, along x and then along z. */
export function listPieceUnknowns(
  { knots, pushes }: Pick<IHeldModel.IGroup, "knots" | "pushes">,
  piece: number,
): readonly number[] {
  const knot: number = knots[piece]!;
  const [x0, x1, z0, z1]: readonly [number, number, number, number] = pushes[piece]!;
  return [knot, knot + 1, x0, x1, knot + 2, knot + 3, z0, z1];
}
