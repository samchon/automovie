import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { humanMouthCrownLingualBounds } from "./humanMouthCrownLingualBounds";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { readHumanCrownSketch } from "./readHumanCrownSketch";

const TEETH: IAutoMovieHumanToothPlacement[] = createHumanSkinTubeFace().mouth.teeth;

test("a sketch passes through its points and reads a circle's points as a circle", (): void => {
  const points: AutoMovieVector2Tuple[] = Array.from({ length: 8 }, (_, k): AutoMovieVector2Tuple =>
    [3 * Math.cos((k * Math.PI) / 4), 3 * Math.sin((k * Math.PI) / 4)]);
  const readings: AutoMovieVector2Tuple[] = readHumanCrownSketch(points);
  points.forEach(([x, y], k) => {
    const [a, b]: AutoMovieVector2Tuple = readings[(k * readings.length) / 8]!;
    assert.ok(Math.hypot(a - x, b - y) < 1e-12);
  });
  // A cubic through eight points of a circle leaves it by under 0.2 percent.
  for (const [x, y] of readings) assert.ok(Math.abs(Math.hypot(x, y) / 3 - 1) < 2e-3);
});

test("every crown keeps its measured width at the contacts and its neck at the gum", (): void => {
  for (const tooth of TEETH) {
    const { rows, tip }: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections(tooth);
    const widths: number[] = rows.map(({ outline }) => 2 * Math.max(...outline.map(([side]) => side)));
    const depths: number[] = rows.map(({ outline }) => {
      const fronts: number[] = outline.map(([, front]) => front);
      return Math.max(...fronts) - Math.min(...fronts);
    });
    assert.ok(Math.abs(Math.max(...widths) / tooth.crown.width - 1) < 0.02, tooth.name);
    assert.ok(Math.abs(widths[0]! / tooth.crown.neck - 1) < 0.02, tooth.name);
    assert.ok(Math.abs(Math.max(...depths) / tooth.crown.depth - 1) < 0.1, tooth.name);
    // The crown closes above every sketch.
    assert.equal(Math.sign(tip[1] - tooth.neck[1]), Math.sign(tooth.axis[1]));
    assert.ok(rows.every(({ above }) => above < tooth.crown.height));
  }
});

test("neighbouring crowns stay apart at every sketch", (): void => {
  const right: IAutoMovieHumanToothPlacement[] = TEETH.filter((tooth) => tooth.neck[2] > 0);
  for (const [i, tooth] of right.entries()) {
    const next: IAutoMovieHumanToothPlacement | undefined = right[i + 1];
    if (next?.jaw !== tooth.jaw) continue;
    const places = (t: IAutoMovieHumanToothPlacement): AutoMovieVector3Tuple[] => {
      const { rows, at }: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections(t);
      return rows.flatMap(({ above, outline }) => outline.map((reading) => at(above, reading)));
    };
    // The plane between them stands square to the mean of their directions.
    const along: [number, number] = [tooth.along[0] + next.along[0], tooth.along[2] + next.along[2]];
    const read = ([x, , z]: AutoMovieVector3Tuple): number => x * along[0] + z * along[1];
    assert.ok(
      Math.max(...places(tooth).map(read)) < Math.min(...places(next).map(read)),
      `${tooth.name} crosses ${next.name}`,
    );
  }
});

test("a tongue section is bounded by the crowns beside it alone", (): void => {
  const tooth: IAutoMovieHumanToothPlacement = {
    name: "lower.right.firstMolar", jaw: "lower",
    crown: { name: "firstMolar", kind: "molar", width: 10, depth: 8, height: 8, neck: 10 },
    neck: [0, 0, 20], axis: [0, 1, 0], along: [-1, 0, 0], out: [0, 0, 1],
  };
  const mirror: IAutoMovieHumanToothPlacement = { ...tooth, neck: [0, 0, -20], out: [0, 0, -1] };
  const [beside, over, ahead] = humanMouthCrownLingualBounds([tooth, mirror], [
    { x: 0, from: 1, to: 6 }, { x: 0, from: 9, to: 12 }, { x: 8, from: 1, to: 6 },
  ]);
  // Half of the depth lies on the tongue's side at the widest level.
  assert.ok(Math.abs(beside! - 16) < 0.2, `${beside}`);
  assert.deepEqual([over, ahead], [Infinity, Infinity]);
});
