/**
 * The share of a tetrahedron's volume that lies below height 0, from the heights of its
 * four corners.
 *
 * A plane cuts an edge at a share of its length that its two heights tell. With one corner
 * below, the part there is a smaller tetrahedron, whose share is the product of the three
 * edges. With one above it is the rest. With two below, `a` and `b`, the part is a wedge of
 * three tetrahedra.
 */
export function shareBelow(heights: readonly number[]): number {
  const [below, above]: readonly number[][] = [[], []];
  for (const height of heights) (height < 0 ? below! : above!).push(height);
  if (below!.length === 0) return 0;
  if (above!.length === 0) return 1;
  const cut = (from: number, to: number): number => from / (from - to);
  if (below!.length === 1)
    return above!.reduce((share, one) => share * cut(below![0]!, one), 1);
  if (above!.length === 1)
    return 1 -
    below!.reduce((share, one) => share * cut(above![0]!, one), 1);
  const [a, b] = below!;
  const [c, d] = above!;
  const [ac, ad, bc, bd] = [cut(a!, c!), cut(a!, d!), cut(b!, c!), cut(b!, d!)];
  return ac * ad + ad * bc * (1 - ac) + bc * bd * (1 - ad);
}
