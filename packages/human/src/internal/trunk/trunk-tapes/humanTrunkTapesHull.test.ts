import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkTapesHull } from "./humanTrunkTapesHull";

test("Trunk tape hull spans a concave outline's convex hull", () => {
  // A 40 by 20 rectangle with a notch cut into its long side.
  const points: [number, number][] = [
    [0, 0],
    [20, 8],
    [40, 0],
    [40, 20],
    [0, 20],
  ];
  assert.ok(Math.abs(humanTrunkTapesHull(points) - 120) < 1e-9);
});

test("Trunk tape hull of a regular polygon is its perimeter", () => {
  const n: number = 12;
  const points: [number, number][] = Array.from({ length: n }, (_, i) => [
    10 * Math.cos((2 * Math.PI * i) / n),
    10 * Math.sin((2 * Math.PI * i) / n),
  ]);
  assert.ok(Math.abs(humanTrunkTapesHull(points) - n * 20 * Math.sin(Math.PI / n)) < 1e-9);
});
