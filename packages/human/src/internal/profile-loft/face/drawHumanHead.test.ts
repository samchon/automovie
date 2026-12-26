import assert from "node:assert/strict";
import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import type { IHumanMouth } from "./IHumanMouth";
import { drawHumanHead } from "./drawHumanHead";

const RADIUS: number = 80;
const AXIS: number = 60;

/** An upright round post from 1380 to 1680 mm, whose foremost line lies ahead. */
const post: IHumanHead["at"] = (place, turn) => [RADIUS * M.cos(turn * Math.PI / 180), 1380 + 100 * place, AXIS + RADIUS * M.sin(turn * Math.PI / 180)];

const HEAD: Pick<IHumanHead, "tube" | "at" | "steep" | "landmarks"> = {
  at: post,
  steep: () => 1,
  landmarks: { vertex: [0, 1690, 60], menton: [0, 1470, 115] } as unknown as IHumanHead["landmarks"],
  tube: {
    reach: { from: 0, root: 0, to: 3, depth: 0 },
    girdle: 55,
    frame: () => ({ origin: [0, 1500, AXIS], along: [0, 1, 0], side: [1, 0, 0], front: [0, 0, 1] }),
    placeOf: () => 1.5,
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: () => 0,
    at: post,
  },
};

/** A mouth 50 mm wide on a level line of the post, with 8 mm of red over and under it. */
const MOUTH: Pick<IHumanMouth, "half" | "under" | "beside" | "middle" | "contact"> = {
  half: 25, under: 4,
  beside: (left, height) => Math.max(0, M.hypot(Math.max(0, Math.abs(left) - 25), height - 1500) - 8),
  middle: () => 1500,
  contact: (side) => [1500, AXIS + Math.sqrt(RADIUS * RADIUS - 625 * side * side)],
};

/** Lids so far away that the skin of this head never meets them. */
const LID: Pick<IHumanLidOpening, "eye" | "radius" | "beside" | "under"> = { eye: [30, 1560, 120], radius: 12, beside: () => 2, under: 0.5 };

function draw(mouth: typeof MOUTH = MOUTH): AutoMovieVector3Tuple[] {
  return drawHumanHead(HEAD as IHumanHead, [LID as IHumanLidOpening], mouth as IHumanMouth).rows.flat() as AutoMovieVector3Tuple[];
}

/** Whether a point lies before the axis and so near to the red that it goes under the lips. */
function near([left, height, ahead]: AutoMovieVector3Tuple): boolean {
  return ahead > AXIS && MOUTH.beside(left, height) < MOUTH.under;
}

describe("drawHumanHead", () => {
  test("sinks the skin behind the line between the lips under their red, and nowhere else", () => {
    const points: AutoMovieVector3Tuple[] = draw();
    const under: AutoMovieVector3Tuple[] = points.filter((point) => near(point) && MOUTH.beside(point[0], point[1]) === 0 && Math.abs(point[0]) <= MOUTH.half);
    assert.ok(under.length > 0);
    for (const [left, height, ahead] of under)
      assert.ok(ahead < MOUTH.contact(Math.abs(left) / MOUTH.half)[1], `${left}, ${height}: ${ahead}`);
    for (const point of points) if (!near(point))
      assert.ok(Math.abs(M.hypot(point[0], point[2] - AXIS) - RADIUS) < 1e-9, point.join(","));
  });

  test("asks for the depth of the lips only where their skin reaches", () => {
    let asked: number = 0;
    const points: AutoMovieVector3Tuple[] = draw({ ...MOUTH, contact: (side) => (++asked, MOUTH.contact(side)) });
    // The right half mirrors the left one, so it asks for nothing.
    assert.ok(asked > 0 && asked <= points.filter((point) => point[0] >= 0 && near(point)).length, `${asked}`);
  });
});
