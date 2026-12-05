import type { IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkProfileFront } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkProfileFrontCreate } from "./humanTrunkProfileFrontCreate";

function key(y: number, front: number | null): IAutoMovieHumanTrunkKey {
  return { y, width: 150, middle: 0, front, back: -100, squareFront: 0, squareBack: 0, anterior: 0.5 };
}

test("Front profile passes every key that fixes a front and skips girth-only keys", () => {
  const p: IAutoMovieHumanTrunkProfileFront.IProfile = humanTrunkProfileFrontCreate([
    key(800, 90),
    key(950, null),
    key(1100, 120),
    key(1300, 110),
  ]);
  assert.deepEqual(p.marks, [
    [800, 90],
    [1100, 120],
    [1300, 110],
  ]);
  for (const [y, front] of p.marks) assert.ok(Math.abs(p.at(y) - front) < 1e-12);
});

test("Front profile is straight through collinear keys", () => {
  const p: IAutoMovieHumanTrunkProfileFront.IProfile = humanTrunkProfileFrontCreate([
    key(800, 100),
    key(1000, 110),
    key(1200, 120),
  ]);
  assert.ok(Math.abs(p.at(900) - 105) < 1e-12);
});
