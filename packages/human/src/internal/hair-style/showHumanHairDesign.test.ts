import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHairDesign } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanHairstyles } from "../../hair/AutoMovieHumanHairstyles";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";
import { showHumanHairDesign } from "./showHumanHairDesign";

const RADIUS: number = 0.09;
const CENTRE: AutoMovieVector3Tuple = [0.2, 1.5, -0.1];

/** Share shown at the back of the head, a way beside its middle, metres. */
function show(points: readonly number[], elevation: number, beside: number): number {
  const design: IAutoMovieHumanHairDesign = {
    ...AutoMovieHumanHairstyles.pigtails.style,
    parts: [{ name: "middle", points: points.map((level: number) => ({ bearing: 180, elevation: level })) }],
  };
  const aim: AutoMovieVector3Tuple = aimHumanScalpPoint({ bearing: 180, elevation }, 1);
  const turn: number = beside / RADIUS;
  const at: number[] = [aim[0] * AutoMovieGeometryMath.cos(turn), aim[1] * AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
  return showHumanHairDesign(design, {
    count: 1,
    positions: Float64Array.from(at, (value: number, axis: number): number => CENTRE[axis]! + RADIUS * value),
    normals: Float64Array.from(at),
    edges: Float64Array.of(0.05),
    keys: Uint32Array.of(1),
  }, CENTRE)(0);
}

test("a part shows its scalp as much between far points as at them", (): void => {
  for (const beside of [0, 0.002, 0.006]) {
    const middle: number = show([40, -40], 0, beside);
    assert.ok(Math.abs(middle - show([40, 0, -40], 0, beside)) < 1e-9, `${beside}: ${middle}`);
  }
  assert.ok(show([40, -40], 0, 0) > 0.999);
});

test("gathered hair is rooted everywhere and most of all beside a part", (): void => {
  assert.ok(show([40, -40], 0, 0.002) > show([40, -40], 0, 0.006));
  assert.ok(show([40, -40], 0, 0.02) > 0 && show([40, -40], 0, 0.02) < 0.05);
});
