import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepare } from "../engineViewSectionConic/prepare";
import { observations } from "./observations";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("keeps the measured fields and samples the source", (): void => {
  const source = { ...prepare(box, shoulders), girth: 12.5 };
  const section = observations(source);
  assert.equal(section.girth, 12.5);
  assert.equal(section.conics, source.conics);
  assert.equal(section.guides, source.guides);
  // A guide and fifteen native turns in each of four quarters.
  assert.equal(section.knots.length, 64);
  assert.deepEqual(section.fullness, [0, 0, 0, 0]);
  assert.deepEqual(section.diagonals, [0, 0, 0, 0]);
});
