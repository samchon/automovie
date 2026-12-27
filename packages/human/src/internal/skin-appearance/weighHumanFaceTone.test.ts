import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { weighHumanFaceTone } from "./weighHumanFaceTone";

type IFace = Parameters<typeof weighHumanFaceTone>[0];

/** A face whose eyes stand 60 mm over its lips, scaled about the lips. */
function face(scale: number): IFace {
  return {
    axis: 0.01, radius: 0.09 * scale, eye: [32 * scale, 1600 + 60 * scale],
    eyeOuter: [47 * scale, 1600 + 60 * scale], noseWing: [17 * scale, 1600 + 34 * scale],
    noseBase: 1600 + 20 * scale, mouthLine: 1600,
    foreheadTop: 1600 + 130 * scale, menton: 1600 - 45 * scale,
  };
}

/** Flush and shade at an arc across the face and a height over the lips, millimetres. */
function weigh(wearer: IFace, across: number, up: number, facing: number = 1): [number, number] {
  const angle: number = across / 1000 / wearer.radius;
  const out: [number, number] = [-1, -1];
  weighHumanFaceTone(
    wearer, wearer.axis + wearer.radius * AutoMovieGeometryMath.cos(angle), (wearer.mouthLine + up) / 1000,
    wearer.radius * AutoMovieGeometryMath.sin(angle), facing, out,
  );
  assert.ok(out[0] >= 0 && out[1] >= 0);
  return out;
}

test("the whole face is flushed, the cheeks and nose most, and only the skin under the eye is shaded", (): void => {
  const [forehead]: [number, number] = weigh(face(1), 20, 100);
  assert.ok(forehead > 0.5 && forehead < 0.7, `${forehead}`);
  assert.ok(weigh(face(1), 0, 24)[0] > forehead + 0.2);
  for (const side of [-1, 1]) {
    assert.ok(weigh(face(1), 40 * side, 34)[0] > forehead + 0.2);
    const deep: number = weigh(face(1), 32 * side, 47)[1];
    assert.ok(deep > 0.4 && deep < 0.5, `${deep}`);
    assert.ok(weigh(face(1), 32 * side, 66)[1] < 0.1 * deep);
    assert.ok(weigh(face(1), 32 * side, 20)[1] < 0.1 * deep);
  }
  assert.equal(weigh(face(1), 0, 47)[1], 0);
});

test("the tone passes into the neck and the scalp without a step", (): void => {
  for (const across of [0, 30, 60])
    for (let up: number = -80; up < 170; ++up) {
      const [here, next]: number[] = [up, up + 1].map((height: number): number => weigh(face(1), across, height)[0]);
      assert.ok(Math.abs(here! - next!) < 0.06, `${across} ${up}`);
    }
});

test("the tone follows the wearer's own landmarks and leaves the back of the head alone", (): void => {
  for (const [across, up] of [[44, 35], [-30, 47], [3, 23], [12, 90]] as const) {
    const [small, large]: [number, number][] = [weigh(face(1), across, up), weigh(face(1.2), 1.2 * across, 1.2 * up)];
    assert.ok(nclose(small![0], large![0], 1e-9) && nclose(small![1], large![1], 1e-9));
    assert.deepEqual(weigh(face(1), across, up, -1), [0, 0]);
  }
  // Below the jaw and over the hairline the skin keeps its own colour.
  assert.deepEqual(weigh(face(1), 0, -70), [0, 0]);
  assert.deepEqual(weigh(face(1), 0, 155), [0, 0]);
});
