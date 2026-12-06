import type { IAutoMovieAffordance, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IProp } from "./ladder-access-surface/IProp";
import { ladderAccessSurface } from "./ladderAccessSurface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function surface(id: string, kind: IAutoMovieAffordance["kind"], width?: number, depth?: number): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: { translation: { x: 0, y: 2.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
    ...(width === undefined ? {} : { width }),
    ...(depth === undefined ? {} : { depth }),
  };
}
const PROP: IProp = {
  fixed: true,
  affordances: [surface("deck", "surface", 1.2, 0.8), surface("rail", "bar", 1.2, 0.8), surface("ledge", "surface", 1.2)],
};

test("admits the named fixed rectangular surface with both spans", () => {
  const deck = ladderAccessSurface(PROP, "deck");
  assert.equal(deck?.id, "deck");
  assert.equal(deck?.width, 1.2);
  assert.equal(deck?.depth, 0.8);
});

test("admits no other kind, no missing span and no unknown point", () => {
  assert.equal(ladderAccessSurface(PROP, "rail"), undefined);
  assert.equal(ladderAccessSurface(PROP, "ledge"), undefined);
  assert.equal(ladderAccessSurface(PROP, "roof"), undefined);
});

test("admits no surface on a loose, moving or articulated prop", () => {
  const motion = (): IAutoMovieRigidTransform => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  for (const prop of [{ affordances: PROP.affordances }, { ...PROP, motion }, { ...PROP, hasArticulations: true }])
    assert.equal(ladderAccessSurface(prop, "deck"), undefined);
});
