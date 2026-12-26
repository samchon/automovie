import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieHumanNose } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanHead } from "./IHumanHead";
import { drawHumanNostril } from "./drawHumanNostril";

const WIDTH: number = 36;

/** The underside of a nose whose columella lies level: a plane that rises steeply behind the opening's plane. */
const HEAD: Pick<IHumanHead, "front" | "landmarks"> = {
  front: (_, height) => 140 + 1000 * (height - 1530),
  landmarks: { alare: [WIDTH / 2, 1530, 128], pronasale: [0, 1530, 150], subnasale: [0, 1530, 132] } as unknown as IHumanHead["landmarks"],
};

/** The rim of the opening seen from below: left and forward. */
function rim(nose: Partial<IAutoMovieHumanNose> = {}): (readonly [left: number, ahead: number])[] {
  const { rows } = drawHumanNostril(HEAD, { width: WIDTH, height: 50, protrusion: 18, ...nose });
  return rows[1]!.map(([left, , ahead]: AutoMovieVector3Tuple) => [left, ahead]);
}

/** Distance and direction from one point of the rim to the one across from it. */
function axis(points: ReturnType<typeof rim>, from: number): readonly [length: number, angle: number] {
  const [a, b] = [points[from]!, points[from + points.length / 2]!];
  return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI];
}

describe("drawHumanNostril", () => {
  test("opens the nostril by the length, the breadth and the angle the person states", () => {
    for (const [nostrilLength, nostrilBreadth, nostrilAngle] of [[9, 6, 0], [14, 5, 45], [7, 7, -10]] as const) {
      const points: ReturnType<typeof rim> = rim({ nostrilLength, nostrilBreadth, nostrilAngle });
      const [length, angle] = axis(points, 0);
      assert.ok(Math.abs(length - nostrilLength) < 1e-6, `${length}`);
      assert.ok(Math.abs(angle - nostrilAngle) < 1e-6, `${angle}`);
      assert.ok(Math.abs(axis(points, points.length / 4)[0] - nostrilBreadth) < 1e-6);
    }
  });

  test("takes shares of the nose's width for a person who states nothing", () => {
    const [own, large] = [rim(), rim({ width: 1.2 * WIDTH })];
    for (const from of [0, own.length / 4]) {
      const [[length, angle], [longer, same]] = [axis(own, from), axis(large, from)];
      assert.ok(Math.abs(longer - 1.2 * length) < 1e-6, `${length} and ${longer}`);
      assert.ok(Math.abs(same - angle) < 1e-6, `${angle} and ${same}`);
    }
  });
});
