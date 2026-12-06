import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { poleSide } from "./poleSide";

const parent = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const root: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("poleSide", () => {
  test("reads the unit direction from the root-target line toward the pole", () => {
    const side = poleSide({ parent, target: { x: 0, y: 0, z: 0 }, pole: { x: 0, y: 0.5, z: 3 } }, root);
    assert.ok(vclose(side!, { x: 0, y: 0, z: 1 }, 1e-15));
  });

  test("names none without a pole or with a pole on the line", () => {
    assert.equal(poleSide({ parent, target: { x: 0, y: 0, z: 0 } }, root), null);
    assert.equal(
      poleSide({ parent, target: { x: 0, y: 0, z: 0 }, pole: { x: 0, y: -4, z: 0 } }, root),
      null,
    );
  });

  test("reads the pole's own direction for a target at the root", () => {
    const side = poleSide({ parent, target: root, pole: { x: 3, y: 1, z: 4 } }, root);
    assert.ok(vclose(side!, { x: 0.6, y: 0, z: 0.8 }, 1e-15));
  });
});
