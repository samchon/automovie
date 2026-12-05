import type { IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkProfileBack } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkProfileBackCreate } from "./humanTrunkProfileBackCreate";

function key(y: number, back: number | null): IAutoMovieHumanTrunkKey {
  return { y, width: 150, middle: 0, front: 100, back, squareFront: 0, squareBack: 0, anterior: 0.5 };
}

test("Back profile passes every key that fixes a back", () => {
  const keys: IAutoMovieHumanTrunkKey[] = [key(800, -110), key(1000, null), key(1100, -95), key(1400, -120)];
  const p: IAutoMovieHumanTrunkProfileBack.IProfile = humanTrunkProfileBackCreate(keys);
  assert.deepEqual(p.marks, [
    [800, -110],
    [1100, -95],
    [1400, -120],
  ]);
  for (const [y, back] of p.marks) assert.ok(Math.abs(p.at(y) - back) < 1e-12);
});

test("Back profile is straight through collinear keys", () => {
  const p: IAutoMovieHumanTrunkProfileBack.IProfile = humanTrunkProfileBackCreate([
    key(800, -100),
    key(900, -110),
    key(1100, -130),
  ]);
  assert.ok(Math.abs(p.at(1000) - -120) < 1e-12);
});
