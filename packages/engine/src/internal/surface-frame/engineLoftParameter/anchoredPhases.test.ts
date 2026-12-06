import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { anchoredPhases } from "./anchoredPhases";

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-14, `${actual} vs ${expected}`);
}

test("maps each half by arclength from the front crossing", () => {
  // Front crossing at vertex 0 (x = 1), back at vertex 2; edges are √2 long.
  const p: number[] = anchoredPhases([[1, 0], [0, 1], [-1, 0], [0, -1]], [0, 0], true);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((expected: number, i: number): void => close(p[i]!, expected));
});

test("pins the back crossing at π only with halves", () => {
  // A kite whose +Z half is longer than its −Z half.
  const kite: [number, number][] = [[1, 0], [0, 3], [-1, 0], [0, -1]];
  close(anchoredPhases(kite, [0, 0], true)[2]!, Math.PI);
  const upper: number = 2 * Math.hypot(1, 3);
  const perimeter: number = upper + 2 * Math.SQRT2;
  // Without halves the back vertex sits at its share of the whole perimeter.
  close(anchoredPhases(kite, [0, 0], false)[2]!, (2 * Math.PI * upper) / perimeter);
});

test("anchors at crossings inside edges", () => {
  // The square [−1, 1]² crosses z = 0 mid-edge: front at 3.5, back at 1.5.
  // Vertex 0 lies one unit past the front of a 4-unit half; vertex 2 five.
  const p: number[] = anchoredPhases([[1, 1], [-1, 1], [-1, -1], [1, -1]], [0, 0], true);
  close(p[0]!, Math.PI / 4);
  close(p[2]!, (5 * Math.PI) / 4);
});

test("refuses a section that never crosses its axis plane", () => {
  assert.throws(
    () => anchoredPhases([[0, 1], [1, 1], [1, 2]], [0, 0], true),
    /Sagittal phase needs a section crossing its axis plane/,
  );
});
