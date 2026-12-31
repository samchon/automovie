import assert from "node:assert/strict";

import type { IPartProducts } from "../part-changes/IPartProducts";

/** Check the finish on every matching piece, including repeated parts of an assembly. */
export function assertPieceColors(
  product: IPartProducts,
  expected: Readonly<Record<string, string>>,
): void {
  assert.ok(product.looks);
  const looks = Object.entries(product.looks);
  for (const [piece, color] of Object.entries(expected)) {
    const matches = looks.filter(([id]) => id.includes(piece));
    assert.ok(matches.length > 0, `No drawn piece named ${piece}`);
    for (const [id, look] of matches) assert.equal(look.color, color, id);
  }
}
