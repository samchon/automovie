import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmTrajectorySiteEqualities } from "./prepareHumanArmTrajectorySiteEqualities";
import { prepareHumanArmTrajectorySiteRegion } from "./prepareHumanArmTrajectorySiteRegion";

test("projects an outside contact and keeps the supplied Jacobian rows", () => {
  const rows = prepareHumanArmTrajectorySiteEqualities(5, "tip")({
    offsets: [6, 8],
    index: [3, 8],
    offsetRows: [
      [7, 2],
      [0, -3],
    ],
  });

  assert.deepEqual(rows, [
    { key: "tip|0", index: [3, 8], coef: [7, 2], l: -3, u: -3 },
    { key: "tip|1", index: [3, 8], coef: [0, -3], l: -4, u: -4 },
  ]);
});

test("pins admitted offsets and moves every component to a point site's centre", () => {
  const contact = {
    offsets: [2, 3, 6],
    index: [3, 8],
    offsetRows: [
      [7, 2],
      [0, -3],
      [1, 1],
    ],
  };
  for (const radius of [7, 8]) {
    const rows = prepareHumanArmTrajectorySiteEqualities(radius, "palm")(contact);
    assert.deepEqual(rows.map(({ l, u }) => [l, u]), [
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
  }

  const point = prepareHumanArmTrajectorySiteEqualities(0, "palm")(contact);
  assert.deepEqual(point.map(({ l, u }) => [l, u]), [
    [-2, -2],
    [-3, -3],
    [-6, -6],
  ]);
});

test("normalizes an inscribed 3D region around the clipped contact", () => {
  const rows = prepareHumanArmTrajectorySiteRegion(2 * Math.sqrt(3), "grip", 20)({
    offsets: [3, -4, 1],
    index: [3, 8],
    offsetRows: [
      [7, 2],
      [0, -3],
      [1, 1],
    ],
  });

  assert.deepEqual(rows, [
    { key: "grip|0", index: [3, 8, 20], coef: [7, 2, -2], l: -1, u: -1 },
    { key: "grip|0|box", index: [20], coef: [1], l: -2, u: 0 },
    { key: "grip|1", index: [3, 8, 21], coef: [0, -3, -2], l: 2, u: 2 },
    { key: "grip|1|box", index: [21], coef: [1], l: 0, u: 2 },
    { key: "grip|2", index: [3, 8, 22], coef: [1, 1, -2], l: 0, u: 0 },
    { key: "grip|2|box", index: [22], coef: [1], l: -1.5, u: 0.5 },
  ]);
});
