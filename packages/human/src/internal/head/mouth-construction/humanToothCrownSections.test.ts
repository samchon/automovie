import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { humanMouthCrownLingualBounds } from "./humanMouthCrownLingualBounds";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { readHumanCrownSketch } from "./readHumanCrownSketch";

test.each([2, 4])("uses one placement per crown for %i separate teeth", (count) => {
  let reads = 0;
  for (let i = 0; i < count; ++i) {
    const tooth: IAutoMovieHumanToothPlacement = {
      name: "lower.right.firstMolar", jaw: "lower", side: "right",
      crown: { name: "firstMolar", kind: "molar", width: 10, depth: 8, height: 8, neck: 10 },
      neck: [i, 0, 20], axis: [0, 1, 0], along: [-1, 0, 0], out: [0, 0, 1],
    };
    const { rows, tip, at } = humanToothCrownSections({
      ...tooth,
      get neck(): AutoMovieVector3Tuple {
        ++reads;
        return tooth.neck;
      },
    });
    assert.deepEqual(tip, [i, 8, 20]);
    for (const { above, outline } of rows)
      for (const [x, y] of outline)
        assert.deepEqual(at(above, [x, y]), [i + x, above, 20 + y]);
  }
  assert.equal(reads, count);
});

test.each([2, 4])("reads eight points once per sketch over %i changes and undo", (count) => {
  const points: AutoMovieVector2Tuple[] = Array.from({ length: 8 }, (_, i) => [i * i, 8 - i]);
  let reads = 0;
  const measured = new Proxy(points, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const original = readHumanCrownSketch(points);
  for (let i = 0; i < count; ++i) {
    points[3]![0] = i % 2 === 0 ? -5 : 9;
    const curve = readHumanCrownSketch(measured);
    assert.deepEqual(curve, i % 2 === 0 ? readHumanCrownSketch(points) : original);
    points.forEach(([x, y], k) => {
      const [a, b] = curve[8 * k]!;
      assert.ok(AutoMovieGeometryMath.hypot(a - x, b - y) < 1e-12);
    });
  }
  assert.equal(reads, 8 * count);
});

test("a sketch passes through its points and reads a circle's points as a circle", (): void => {
  const points: AutoMovieVector2Tuple[] = Array.from({ length: 8 }, (_, k): AutoMovieVector2Tuple =>
    [3 * AutoMovieGeometryMath.cos((k * Math.PI) / 4), 3 * AutoMovieGeometryMath.sin((k * Math.PI) / 4)]);
  const readings: AutoMovieVector2Tuple[] = readHumanCrownSketch(points);
  points.forEach(([x, y], k) => {
    const [a, b]: AutoMovieVector2Tuple = readings[(k * readings.length) / 8]!;
    assert.ok(AutoMovieGeometryMath.hypot(a - x, b - y) < 1e-12);
  });
  // A cubic through eight points of a circle leaves it by under 0.2 percent.
  for (const [x, y] of readings) assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, y) / 3 - 1) < 2e-3);
});

describe.each(Object.entries(HUMAN_TEST_FACES))("the crowns of a %s face", (_name, face): void => {
  const TEETH: IAutoMovieHumanToothPlacement[] = face.mouth.teeth;

  test("every crown keeps its measured width at the contacts, its neck at the gum and its depth", (): void => {
    for (const tooth of TEETH) {
      const { width, depth, height, neck, kind } = tooth.crown;
      const { rows, tip }: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections(tooth);
      // The curve passes through every eighth reading, the points of the law's own sketch.
      const points: AutoMovieVector2Tuple[][] =
        rows.map(({ outline }) => outline.filter((_, i) => i % 8 === 0) as AutoMovieVector2Tuple[]);
      const widthOf = (row: number): number => 2 * Math.max(...points[row]!.map(([side]) => side));
      const contact: number = rows.findIndex(({ above }) =>
        Math.abs(above - HUMAN_MOUTH_PRIOR_CROWN[kind].contact * height) < 1e-9);
      assert.ok(Math.abs(widthOf(contact) - width) < 1e-9, tooth.name);
      assert.ok(Math.abs(widthOf(0) - neck) < 1e-9, tooth.name);
      const reach: number = Math.max(...points.flat().map(([, front]) => Math.abs(front)));
      assert.ok(Math.abs(2 * reach - depth) < 1e-9, tooth.name);
      // The crown closes above every sketch.
      assert.equal(Math.sign(tip[1] - tooth.neck[1]), Math.sign(tooth.axis[1]));
      assert.ok(rows.every(({ above }) => above < height));

      // A crown of twice the size has twice every length.
      const twice: ReturnType<typeof humanToothCrownSections> = humanToothCrownSections({
        ...tooth, crown: { ...tooth.crown, width: 2 * width, depth: 2 * depth, height: 2 * height, neck: 2 * neck },
      });
      for (const [i, { above, outline }] of twice.rows.entries()) {
        assert.ok(Math.abs(above - 2 * rows[i]!.above) < 1e-9, tooth.name);
        for (const [k, reading] of outline.entries())
          for (const axis of [0, 1] as const)
            assert.ok(Math.abs(reading[axis] - 2 * rows[i]!.outline[k]![axis]) < 1e-9, tooth.name);
      }
    }
  });

  test("wear of two millimetres shortens a crown by two and leaves the rest", (): void => {
    for (const tooth of TEETH) {
      const [whole, worn] = [undefined, 2].map((wear) =>
        humanToothCrownSections({ ...tooth, crown: { ...tooth.crown, ...(wear && { wear }) } })) as [
          ReturnType<typeof humanToothCrownSections>, ReturnType<typeof humanToothCrownSections>,
        ];
      const lost: number = Math.sqrt(whole.tip.map((value, k) => value - worn.tip[k]!).reduce((sum, value) => sum + value * value, 0));
      assert.ok(Math.abs(lost - 2) < 1e-9, tooth.name);
      assert.deepEqual(worn.rows[0], whole.rows[0]);
      assert.ok(worn.rows.every(({ above }) => above < tooth.crown.height - 2));
    }
  });

  test("neighbouring crowns stay apart at every sketch", (): void => {
    const right: IAutoMovieHumanToothPlacement[] = TEETH.filter((tooth) => tooth.side === "right");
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
});

test("a tongue section is bounded by the crowns beside it alone", (): void => {
  const tooth: IAutoMovieHumanToothPlacement = {
    name: "lower.right.firstMolar", jaw: "lower", side: "right",
    crown: { name: "firstMolar", kind: "molar", width: 10, depth: 8, height: 8, neck: 10 },
    neck: [0, 0, 20], axis: [0, 1, 0], along: [-1, 0, 0], out: [0, 0, 1],
  };
  const mirror: IAutoMovieHumanToothPlacement = { ...tooth, side: "left", neck: [0, 0, -20], out: [0, 0, -1] };
  const [beside, over, ahead] = humanMouthCrownLingualBounds([tooth, mirror], [
    { x: 0, from: 1, to: 6 }, { x: 0, from: 9, to: 12 }, { x: 8, from: 1, to: 6 },
  ]);
  // Half of the depth lies on the tongue's side at the widest level.
  assert.ok(Math.abs(beside! - 16) < 0.2, `${beside}`);
  assert.deepEqual([over, ahead], [Infinity, Infinity]);
});
