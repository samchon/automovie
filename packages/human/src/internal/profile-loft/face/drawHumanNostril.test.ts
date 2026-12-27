import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanNose } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanNose } from "./IHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { layHumanNose } from "./layHumanNose";

const WIDTH: number = 36;
const LANDMARKS: Parameters<typeof layHumanNose>[0] = { sellion: [0, 1580, 128], subnasale: [0, 1530, 132], pronasale: [0, 1542, 148] };

function noseOf(stated: Partial<IAutoMovieHumanNose> = {}): IHumanNose {
  return layHumanNose(LANDMARKS, "female", { width: WIDTH, height: 50, protrusion: 20, ...stated }, () => LANDMARKS.subnasale[2]);
}

/** The rim of the opening on the underside of the nose: left, and ahead from the subnasale. */
function rim(stated: Partial<IAutoMovieHumanNose> = {}): (readonly [left: number, ahead: number])[] {
  const nose: IHumanNose = noseOf(stated);
  const [, y, z]: AutoMovieVector3Tuple = nose.place(0, 1, 0);
  const [rise, run]: [number, number] = [y - LANDMARKS.subnasale[1], z - LANDMARKS.subnasale[2]];
  const { rows } = drawHumanNostril(nose);
  return rows[1]!.map(([left, up, forward]) => [left, (up - LANDMARKS.subnasale[1]) * rise + (forward - LANDMARKS.subnasale[2]) * run]);
}

/** Distance and direction from one point of the rim to the one across from it. */
function axis(points: ReturnType<typeof rim>, from: number): readonly [length: number, angle: number] {
  const [a, b] = [points[from]!, points[from + points.length / 2]!];
  return [M.hypot(a[0] - b[0], a[1] - b[1]), M.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI];
}

describe("drawHumanNostril", () => {
  test("opens the nostril by the length, the breadth and the angle the person states, before the upper lip", () => {
    for (const [nostrilLength, nostrilBreadth, nostrilAngle] of [[9, 6, 0], [14, 5, 45], [7, 7, -10]] as const) {
      const points: ReturnType<typeof rim> = rim({ nostrilLength, nostrilBreadth, nostrilAngle });
      const [length, angle] = axis(points, 0);
      assert.ok(Math.abs(length - nostrilLength) < 1e-6, `${length}`);
      assert.ok(Math.abs(angle - nostrilAngle) < 1e-6, `${angle}`);
      assert.ok(Math.abs(axis(points, points.length / 4)[0] - nostrilBreadth) < 1e-6);
      assert.ok(points.every(([, ahead]) => ahead > 0), "the opening runs down the lip");
    }
  });

  test("leaves the columella and the wing their published thickness", () => {
    const aside: number[] = rim().map(([left]) => left);
    // 6.92 mm between both nostrils and 4.74 mm of wing on a nose 32.6 mm wide.
    assert.ok(Math.min(...aside) >= 6.92 / 32.6 * WIDTH / 2, `${Math.min(...aside)}`);
    assert.ok(WIDTH / 2 - Math.max(...aside) >= 4.74 / 32.6 * WIDTH, `${Math.max(...aside)}`);
  });

  test("takes shares of the nose's width for a person who states nothing", () => {
    const [own, large] = [rim({ width: 28 }), rim({ width: 1.2 * 28 })];
    for (const from of [0, own.length / 4]) {
      const [[length, angle], [longer, same]] = [axis(own, from), axis(large, from)];
      assert.ok(Math.abs(longer - 1.2 * length) < 1e-6, `${length} and ${longer}`);
      assert.ok(Math.abs(same - angle) < 1e-6, `${angle} and ${same}`);
    }
  });

  test("takes both diameters from the same population as the width before the tip limits them", () => {
    const sites: typeof LANDMARKS = { ...LANDMARKS, pronasale: [0, 1548, 156] };
    for (const [sex, width, length, breadth] of [["female", 37.2, 10.8, 6], ["male", 40.7, 12.05, 6.6]] as const) {
      const { nostril } = layHumanNose(sites, sex, { width, height: 50, protrusion: 30 }, () => sites.subnasale[2]);
      assert.ok(Math.abs(nostril.length - length) < 1e-9);
      assert.ok(Math.abs(nostril.breadth - breadth) < 1e-9);
    }
  });

  test("keeps the wall before the nostril on a broad and flat nose", () => {
    for (const width of [36, 44, 50]) {
      const nose: IHumanNose = noseOf({ width });
      const front: number = Math.max(...rim({ width }).map(([, ahead]) => ahead));
      // The columella turns up into the tip at 0.62 of the way to it, and what stands before the opening is wall.
      assert.ok(front < 0.54 * nose.long, `${width} mm wide: ${front} of ${nose.long}`);
    }
  });
});

test.each([-45, 45])("the turned drop at %i degrees clears the lip at its rearmost point", (nostrilAngle) => {
  let reads: number = 0;
  const nose = layHumanNose({
    sellion: [0, 45, 0], subnasale: [0, 0, 0], pronasale: [0, 9, 12],
  }, "female", { width: 36, height: 45, protrusion: 15, nostrilLength: 8, nostrilBreadth: 8, nostrilAngle },
  () => { ++reads; return 0; });
  const { rows } = drawHumanNostril(nose);
  assert.deepEqual(rows.map((row) => row.length), [40, 40, 40, 40, 40]);
  const ahead = ([, y, z]: AutoMovieVector3Tuple): number => y * nose.out[2] - z * nose.out[1];
  const rim = rows[1]!.map(ahead);
  const rear: number = Math.min(...rim);
  // At 225 degrees (135 for the reflected turn) the transverse semiaxis
  // gains 0.28 / sqrt(2) of its length compared with the circular opening.
  const reach: number = 4 * (1 + 0.28 / (2 * Math.SQRT2));
  assert.ok(nclose(nose.nostril.ahead - rim[nostrilAngle > 0 ? 25 : 15]!, reach, 1e-9));
  assert.ok(nclose(rear, nose.nostril.rear, 1e-9));
  assert.ok(nclose(rear, 0.05 * nose.long, 1e-9));
  for (const point of rows[1]!) {
    const out: number = point[1] * nose.out[1] + point[2] * nose.out[2];
    assert.ok(nclose(out, nose.nostril.tilt * (ahead(point) - rear), 1e-9));
  }
  assert.equal(reads, 0);
});
