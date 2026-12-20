import type { ISolidMeshAppendCursor } from "./ISolidMeshAppendCursor";

/**
 * Only a trim or domain loop can reuse an earlier vertex. Every other
 * grid sample gets a fresh index. Keep this partial incidence private so
 * a later public read still reconciles the complete triangle buffer.
 */
export function solidMeshAppendIncidence(
  indices: readonly number[],
  cursor: ISolidMeshAppendCursor,
): [ISolidMeshAppendCursor, number] {
  const { largest, directed, occupied }: ISolidMeshAppendCursor = cursor;
  for (; cursor.offset + 2 < indices.length; cursor.offset += 3) {
    const a: number = indices[cursor.offset]!;
    const b: number = indices[cursor.offset + 1]!;
    const c: number = indices[cursor.offset + 2]!;
    if (a <= largest && b <= largest) add(a, b);
    if (b <= largest && c <= largest) add(b, c);
    if (c <= largest && a <= largest) add(c, a);
  }
  return [cursor, largest];

  function add(a: number, b: number): void {
    const key: string = `${a}/${b}`;
    occupied.add(a <= b ? key : `${b}/${a}`);
    directed.set(key, 1);
  }
}
