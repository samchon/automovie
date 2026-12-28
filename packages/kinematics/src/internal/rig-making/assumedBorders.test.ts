import type { IAutoMovieRigJoint, IAutoMovieRigRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assumedBorders } from "./assumedBorders";

const ball = (id: string, x: IAutoMovieRigRange | null, y: IAutoMovieRigRange | null): IAutoMovieRigJoint => ({
  id, parent: "root", child: id,
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  motion: {
    type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
    x: { range: x, rest: 0 }, y: { range: y, rest: 0 }, twist: { range: { least: -10, most: 10 }, rest: 0 },
  },
});

describe("The border of a ball between its ranges", (): void => {
  test("is named as a guess where a swing has an end, and not where none has", (): void => {
    const range: IAutoMovieRigRange = { least: -90, most: 90 };
    const findings = assumedBorders([ball("lamp", range, range), ball("free", null, null), ball("arm", null, range)]);
    assert.deepEqual(findings.map(({ severity, value }) => [severity, value]), [["warning", "lamp, arm"]]);
    assert.deepEqual(assumedBorders([ball("free", null, null)]), []);
  });
});
