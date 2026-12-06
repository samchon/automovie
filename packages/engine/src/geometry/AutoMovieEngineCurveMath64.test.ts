import { AutoMovieEngineCurveMath64 as C } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieCurveMath64 } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineCurveMath64 preserves cubic operations, reversed orientation and exact split endpoints", (): void => {
  function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
    return [x, y, z];
  }
  const line: IAutoMovieCurveMath64.Span = [
    p(0, 0, 0),
    p(1, 0, 0),
    p(2, 0, 0),
    p(3, 0, 0),
  ];

  const original: AutoMovieVector3Tuple = p(1, 2, 3);
  assert.deepStrictEqual(C.clone(original), original, "clone");
  assert(C.clone(original) !== original, "clone is fresh");
  assert.deepStrictEqual(C.add(p(1, 2, 3), p(4, 5, 6)), p(5, 7, 9), "add");
  assert.deepStrictEqual(C.sub(p(4, 5, 6), p(1, 2, 3)), p(3, 3, 3), "sub");
  assert.deepStrictEqual(C.scale(p(1, 2, 3), 2), p(2, 4, 6), "scale");
  assert.deepStrictEqual(C.mix(p(0, 0, 0), p(2, 4, 6), 0.5), p(1, 2, 3), "mix");
  assert.deepStrictEqual(
    C.mix(p(0, 0, 0), p(2, 4, 6), 2),
    p(4, 8, 12),
    "extrapolate",
  );

  assert.deepStrictEqual(
    C.hermite(p(0, 0, 0), p(3, 0, 0), p(3, 0, 0), p(3, 0, 0), 1),
    line,
    "hermite",
  );
  const back = C.toHermite(line, 1);
  assert.deepStrictEqual(back.start, p(0, 0, 0), "start");
  assert.deepStrictEqual(back.end, p(3, 0, 0), "end");
  assert.deepStrictEqual(back.startDerivative, p(3, 0, 0), "start derivative");
  assert.deepStrictEqual(back.endDerivative, p(3, 0, 0), "end derivative");
  assert.deepStrictEqual(
    C.toHermite(line, 2).startDerivative,
    p(1.5, 0, 0),
    "derivative over width 2",
  );
  assert(throwsError(() => C.toHermite(line, 0)), "zero width");
  assert(throwsError(() => C.toHermite(line.slice(0, 3), 1)), "three controls");

  assert.deepStrictEqual(C.cubic(line, 0.5), p(1.5, 0, 0), "cubic");
  assert.deepStrictEqual(C.derivative(line, 0.5, 1), p(3, 0, 0), "derivative");
  assert.deepStrictEqual(
    C.derivative(line, 0.5, 3),
    p(1, 0, 0),
    "derivative width 3",
  );

  for (const affine of [false, true]) {
    const [left, right] = C.split(line, 0.5, affine);
    assert.deepStrictEqual(
      left.map((control) => control[0]),
      [0, 0.5, 1, 1.5],
      `left ${affine}`,
    );
    assert.deepStrictEqual(
      right.map((control) => control[0]),
      [1.5, 2, 2.5, 3],
      `right ${affine}`,
    );
  }

  const pieces = C.partition(line, [1, 1, 2]);
  assert.deepStrictEqual(pieces.length, 3, "pieces");
  const ends: [number, number][] = pieces.map((piece): [number, number] => [
    piece[0]![0],
    piece[3]![0],
  ]);
  const expected: [number, number][] = [
    [0, 0.75],
    [0.75, 1.5],
    [1.5, 3],
  ];
  ends.forEach((end, index): void => {
    assert(nclose(end[0], expected[index]![0], 1e-12), `piece ${index} start`);
    assert(nclose(end[1], expected[index]![1], 1e-12), `piece ${index} end`);
  });
  assert(throwsError(() => C.partition(line, [1, 0])), "zero width piece");

  const same: AutoMovieVector3Tuple[] = [
    p(1, 1, 1),
    p(1, 1, 1),
    p(1, 1, 1),
    p(1, 1, 1),
  ];
  assert.deepStrictEqual(
    C.angular(same, [1, 1, 1, 1]),
    [p(0, 0, 0), p(0, 0, 0), p(0, 0, 0), p(0, 0, 0)],
    "equal points have zero handles",
  );
  const supports: AutoMovieVector3Tuple[] = [
    p(0, 0, 0),
    p(1, 0, 0),
    p(2, 0, 0),
    p(3, 0, 0),
  ];
  const zero: AutoMovieVector3Tuple[] = supports.map(
    (): AutoMovieVector3Tuple => p(0, 0, 0),
  );
  const loop = C.spans(supports, zero, [1, 1, 1, 1]);
  assert.deepStrictEqual(
    loop[0],
    [
    p(0, 0, 0),
    p(0, 0, 0),
    p(1, 0, 0),
    p(1, 0, 0),
  ],
    "first span",
  );
  assert.deepStrictEqual(
    loop[3],
    [
    p(3, 0, 0),
    p(3, 0, 0),
    p(0, 0, 0),
    p(0, 0, 0),
  ],
    "wrapped span",
  );
});
