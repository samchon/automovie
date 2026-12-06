import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSource,
  IAutoMovieHumanConicLoft,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRootMerge } from "./humanRootMerge";
import { humanRootMergeExtend } from "./humanRootMergeExtend";
import { humanRootMergeRegister } from "./humanRootMergeRegister";
import { humanRootMergeSize } from "./humanRootMergeSize";

describe("buried root controls", () => {
  test("extends only the four reaches and preserves the far tip", () => {
    const family = section("digit", [12, 8, 10, 6]);
    const tip: IAutoMovieHumanConicLoft.ITip = { from: 15, tip: 20 };
    family.tips = [null, tip];
    const buried = humanRootMergeExtend(family, {
      station: 2,
      reach: [0.5, 2, 0.25, 0.75],
      bury: 1,
    });

    assert.deepEqual(buried.knots, [2, 5, 10, 15]);
    assert.deepEqual(buried.values.map((row) => row[0]), [
      6, 0, 0, 16, -2.5, 0, 0, -4.5, 0.4, 0.4, 0.4, 0.4,
    ]);
    assert.deepEqual(buried.values.map((row) => row.slice(1)), family.values);
    assert.deepEqual(buried.tips?.[0], {
      from: 2, tip: 1, covered: true, rings: 40,
    });
    assert.strictEqual(buried.tips?.[1], tip);
    assert.deepEqual(family.knots, [5, 10, 15]);
    assert.equal(humanRootMergeSize(buried), 9);
  });

  test("registers the requested extreme against the parent and leaves a missed ray alone", () => {
    const parent = section("parent", [10, 10, 10, 10]);
    const child = section("child", [2, 3, 2, 3]);
    const placed = humanRootMergeRegister(child, parent, [{ knot: 1, side: 0, proud: 0.5 }]);

    // The two straight paths coincide, and the parent's positive u guide is 10 mm away.
    close(placed.values[0]![1]!, 10.5);
    assert.deepEqual(
      placed.values[0]!.filter((_value, index) => index !== 1),
      [2, 2],
    );
    assert.deepEqual(placed.values.slice(1), child.values.slice(1));
    assert.deepEqual(child.values[0], [2, 2, 2]);

    const outside = section("outside", [2, 3, 2, 3], 30);
    assert.deepEqual(
      humanRootMergeRegister(outside, parent, [{ knot: 1, side: 0, proud: 0.5 }]).values,
      outside.values,
    );
  });
});

describe("root merge authoring", () => {
  const host: IAutoMovieConstructionSource = {
    type: "source", name: "host", source: "host",
  };
  const part: IAutoMovieConstructionSource = {
    type: "source", name: "part", source: "part",
  };
  const chords: readonly number[] = [2, 3, 5, 7];

  test("preserves the phase clock and converts authored millimetres to metres", () => {
    const result = humanRootMerge({
      name: "joint", host, part, hostFace: "host", partFace: "part",
      chords, scale: 2, mirrored: false, along: false,
    });
    assert.deepEqual(result.parameter, { type: "phase" });
    assert.deepEqual(result.partWidth, {
      type: "chords", values: [0.004, 0.006, 0.01, 0.014], clock: "phase",
    });
    assert.deepEqual(result.hostWidth, result.partWidth);
    assert.strictEqual(result.host, host);
    assert.strictEqual(result.part, part);
  });

  test("reverses reflected phase samples and caps an along-parent merge by curvature", () => {
    const result = humanRootMerge({
      name: "joint", host, part, hostFace: "host", partFace: "part",
      chords, scale: 1, mirrored: true, along: true,
      share: 0.3, columns: 48, rows: 4,
    });
    assert.deepEqual(result.parameter, { type: "arc", rail: "station" });
    assert.deepEqual(result.partWidth, {
      type: "curvature", share: 0.3, cap: 0.007,
      caps: [0.002, 0.007, 0.005, 0.003], clock: "phase", end: null,
    });
    assert.deepEqual(result.hostWidth, result.partWidth);
    assert.equal(result.count, 48);
    assert.equal(result.rows, 4);
    assert.deepEqual(chords, [2, 3, 5, 7]);
  });
});

function section(
  name: string,
  [front, upper, back, lower]: readonly [number, number, number, number],
  x: number = 0,
): IAutoMovieHumanConicLoft.IFamily {
  const centres: AutoMovieVector3Tuple[] = [[x, 0, 0], [x, 0, 20]];
  return {
    name, centres, halves: [], up: [1, 0, 0],
    layout: {
      mirror: false,
      anchors: [
        { kind: "u", guide: true }, { kind: "v", guide: true },
        { kind: "u", guide: true }, { kind: "v", guide: true },
      ],
    },
    knots: [5, 10, 15],
    values: [front, 0, 0, upper, -back, 0, 0, -lower, 0.4, 0.4, 0.4, 0.4]
      .map((value) => [value, value, value]),
  };
}

function close(actual: number, expected: number): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${actual} differs from ${expected}`);
}
