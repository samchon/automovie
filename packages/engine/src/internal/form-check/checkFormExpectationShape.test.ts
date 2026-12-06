import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxOf } from "./boxOf";
import { checkFormExpectationShape } from "./checkFormExpectationShape";

// A closed box spanning [-1, 1] on every axis.
const CUBE: IAutoMovieMesh = boxOf([{ x: -1, y: -1, z: -1 }, { x: 1, y: 1, z: 1 }]);

describe("checkFormExpectationShape", (): void => {
  test("finds nothing when the size, pieces, genera and probes hold", (): void => {
    assert.deepEqual(
      checkFormExpectationShape("form", CUBE, {
        size: { x: { min: 1.9, max: 2.1 }, y: { min: 2, max: 2 } },
        pieces: 1,
        genera: [0],
        solid: [{ x: 0, y: 0, z: 0 }],
        empty: [{ x: 3, y: 0, z: 0 }],
      }),
      [],
    );
  });

  test("names each failed field with its measurement", (): void => {
    const findings = checkFormExpectationShape("box", CUBE, {
      size: { z: { min: 3, max: 4 } },
      pieces: 2,
      genera: [1],
      solid: [{ x: 3, y: 0, z: 0 }],
      empty: [{ x: 0, y: 0, z: 0 }],
    });
    assert.deepEqual(
      findings.map((finding) => finding.field),
      ["size", "pieces", "genera", "solid", "empty"],
    );
    assert.deepEqual(findings[0], { field: "size", subject: "box", axis: "z", measured: 2, expected: { min: 3, max: 4 } });
    assert.deepEqual(findings[1], { field: "pieces", subject: "box", measured: 1, expected: 2 });
    assert.deepEqual(findings[2], { field: "genera", subject: "box", measured: [0], expected: [1] });
  });

  test("fails an empty probe that lies on the surface", (): void => {
    const findings = checkFormExpectationShape("form", CUBE, { empty: [{ x: 1, y: 0, z: 0 }] });
    assert.equal(findings.length, 1);
    assert.equal(findings[0]!.field, "empty");
  });
});
