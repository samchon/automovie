import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { weighHumanFaceTone } from "./weighHumanFaceTone";

type IFace = Parameters<typeof weighHumanFaceTone>[0];

/** A face whose eyes stand 60 mm over its lips, scaled about the lips. */
function face(scale: number): IFace {
  return {
    axis: 0.01, radius: 0.09, eye: [32 * scale, 1600 + 60 * scale], mouthLine: 1600,
    foreheadTop: 1600 + 130 * scale, menton: 1600 - 45 * scale,
  };
}

/** Flush and shade at an arc across the face and a height over the lips, millimetres. */
function weigh(wearer: IFace, across: number, up: number, facing: number = 1): [number, number] {
  const angle: number = across / 1000 / wearer.radius;
  const out: [number, number] = [NaN, NaN];
  weighHumanFaceTone(
    wearer, wearer.axis + wearer.radius * Math.cos(angle), (wearer.mouthLine + up) / 1000,
    wearer.radius * Math.sin(angle), facing, out,
  );
  return out;
}

/** Mean flush over 24 mm squares on both sides, which averages the mottling. */
function flush(across: number, up: number): number {
  let sum: number = 0;
  let count: number = 0;
  for (const side of [-1, 1])
    for (let a: number = -12; a <= 12; a += 2)
      for (let b: number = -12; b <= 12; b += 2) {
        sum += weigh(face(1), side * across + a, up + b)[0];
        ++count;
      }
  return sum / count;
}

test("the cheeks and nose flush, the skin under the eye is shaded and the brow is neither", (): void => {
  const cheek: number = flush(44, 35);
  const nose: number = flush(0, 23);
  const forehead: number = flush(20, 100);
  assert.ok(cheek > 0.5 && nose > 0.2, `${cheek} ${nose}`);
  assert.ok(Math.abs(forehead) < 0.15, `${forehead}`);
  for (const side of [-1, 1]) {
    assert.ok(weigh(face(1), 32 * side, 47)[1] > 0.9);
    assert.ok(weigh(face(1), 32 * side, 60)[1] < 0.2);
    assert.ok(weigh(face(1), 32 * side, 20)[1] < 0.01);
  }
  assert.equal(weigh(face(1), 0, 47)[1], 0);
});

test("the mottling breaks the cheek's flush up without a gap or a second peak", (): void => {
  for (const side of [-1, 1])
    for (let a: number = -8; a <= 8; a += 2)
      for (let b: number = -8; b <= 8; b += 2) {
        const [weight]: [number, number] = weigh(face(1), 44 * side + a, 35 + b);
        assert.ok(weight > 0.4 && weight < 1.3, `${side} ${a} ${b}: ${weight}`);
      }
});

test("the tone follows the wearer's own eyes and lips and leaves the back of the head alone", (): void => {
  for (const [across, up] of [[44, 35], [-30, 47], [3, 23], [12, 90]] as const) {
    const [small, large]: [number, number][] = [weigh(face(1), across, up), weigh(face(1.2), 1.2 * across, 1.2 * up)];
    assert.ok(nclose(small![0], large![0], 1e-9) && nclose(small![1], large![1], 1e-9));
    assert.deepEqual(weigh(face(1), across, up, -1), [0, 0]);
  }
  // Below the chin and over the hairline the skin keeps its own colour.
  assert.deepEqual(weigh(face(1), 0, -60), [0, 0]);
  assert.deepEqual(weigh(face(1), 0, 140), [0, 0]);
});
