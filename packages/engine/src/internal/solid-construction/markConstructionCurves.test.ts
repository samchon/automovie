import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { markConstructionCurves } from "./markConstructionCurves";

describe("markConstructionCurves", () => {
  const curves = [
    { id: "s1", kind: "section" as const, part: "arm", closed: true, points: [0, 0, 0, 1, 0, 0], flagged: false },
    { id: "g1", kind: "guide" as const, part: "arm", closed: false, points: [0, 1, 0], flagged: true },
  ];

  test("marks each curve under its anchor with its kind's legend", () => {
    assert.deepEqual(markConstructionCurves(curves, "body"), [
      {
        path: "body/s1",
        kind: "curve/section",
        label: "section curve",
        color: 0x59a0f4,
        shape: { type: "polyline", points: [0, 0, 0, 1, 0, 0], closed: true },
        flagged: false,
        anchor: "body",
      },
      {
        path: "body/g1",
        kind: "curve/guide",
        label: "guide curve",
        color: 0x59cb89,
        shape: { type: "polyline", points: [0, 1, 0], closed: false },
        flagged: true,
        anchor: "body",
      },
    ]);
  });

  test("uses the bare id at the root anchor", () => {
    assert.equal(markConstructionCurves(curves, "")[0]!.path, "s1");
  });
});
