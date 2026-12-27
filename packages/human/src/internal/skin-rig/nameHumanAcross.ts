/**
 * The name that an expression has on the other side of the face, which is its own name when it moves
 * both sides.
 *
 * @param name The name of the expression.
 */
export function nameHumanAcross(name: string): string {
  return name.replace(/(Left|Right)$/u, (side: string): string =>
    side === "Left" ? "Right" : "Left",
  );
}
