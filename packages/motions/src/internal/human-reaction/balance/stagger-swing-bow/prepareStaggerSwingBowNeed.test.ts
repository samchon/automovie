import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerSwingBowNeed } from "./prepareStaggerSwingBowNeed";

/** A 0.1 m by 0.25 m sole outline centred at x, z, long along +z. */
function sole(x: number, z: number): IAutoMovieVector3[] {
  return [
    { x: x - 0.05, y: 0, z: z - 0.125 },
    { x: x + 0.05, y: 0, z: z - 0.125 },
    { x: x + 0.05, y: 0, z: z + 0.125 },
    { x: x - 0.05, y: 0, z: z + 0.125 },
  ];
}
const NORMAL: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const BUMP = (u: number): number => 16 * u * u * (1 - u) * (1 - u);

test("bows the swing just far enough to clear the fixed sole on either side", () => {
  const need = prepareStaggerSwingBowNeed(sole(0, 0), NORMAL);
  for (const u of [0.25, 0.5, 0.7]) {
    const moving: IAutoMovieVector3[] = sole(0.02, 0.1);
    const [plus, minus] = need(moving, u);
    // Shifted by plus * bump along +x its least x meets the fixed sole's greatest.
    assert.ok(Math.abs(Math.min(...moving.map((p) => p.x)) + plus * BUMP(u) - 0.05) < 1e-12, );
    // Shifted by minus * bump along -x its greatest x meets the fixed sole's least.
    assert.ok(Math.abs(Math.max(...moving.map((p) => p.x)) - minus * BUMP(u) + 0.05) < 1e-12, );
  }
});

test("needs no bow when the soles do not overlap along the walk", () => {
  const need = prepareStaggerSwingBowNeed(sole(0, 0), NORMAL);
  assert.deepEqual(need(sole(0, 0.3), 0.5), [-Infinity, -Infinity]);
  assert.deepEqual(need(sole(0, -0.25), 0.5), [-Infinity, -Infinity]);
});

test("needs an infinite bow at the swing's ends while still overlapping", () => {
  const need = prepareStaggerSwingBowNeed(sole(0, 0), NORMAL);
  assert.deepEqual(need(sole(0, 0.1), 0), [Infinity, Infinity]);
  assert.deepEqual(need(sole(0.2, 0.1), 1), [0, Infinity]);
});
