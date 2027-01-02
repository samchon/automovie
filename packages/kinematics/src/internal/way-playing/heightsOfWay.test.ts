import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layFirstWay } from "../test/layFirstWay";
import { stageRopeBridge } from "../test/stageRopeBridge";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { withTimed } from "../test/trial/withTimed";

const HALF = { x: 0.1, y: 0.1, z: 0.1 };

/** A ground of 4 m width along Z that rises by its slope, with its middle at a place on X and its end on Z. */
const strip = (id: string, x: number, slopeZ: number, end: number = 20): IAutoMovieRigSolidGround => ({
  kind: "terrain", id, material: "surface",
  ground: {
    kind: "ground", spaceId: "land", surfaceId: id, key: id, holes: [],
    rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ },
    boundary: [{ x: x - 2, z: -20 }, { x: x + 2, z: -20 }, { x: x + 2, z: end }, { x: x - 2, z: end }],
  },
});

/** Metres that a cart has risen after a straight route of 10 m, which begins at a place on X. */
const riseOf = (x: number, onto: readonly string[], within: IAutoMovieFrameReference = TRIAL_WORLD): number => {
  const block: IAutoMovieRig = createBlockRig({ id: "land", half: HALF, mass: null, sites: [] });
  const land: IAutoMovieRig = { ...block, links: [{ ...block.links[0]!, solids: [strip("flat", 5, 0), strip("hill", 0, 0.1)] }] };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "route", end: atMoment("end"),
    bodies: [
      placeBody("land", land, {}, true),
      placeBody("cart", createBlockRig({ id: "cart", half: HALF, mass: 2, sites: [] }), { place: { position: { x, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      {
        type: "path", id: "rolls", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: { type: "route", frame: onBody("cart"), in: within, pieces: [{ kind: "straight", length: 10 }], onto, attitude: { type: "free" } },
      },
    ],
  };
  return withTimed(staging, ({ ways }) => {
    const [from, to] = [0, 4].map((second) => {
      const place: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(ways[0]!.place, second, second === 0 ? "right" : "left", place);
      return place[1]!;
    });
    return to! - from!;
  });
};

describe("A route that follows a body in height", (): void => {
  test("rises with the ground that lies under it", (): void => {
    near(riseOf(0, ["land"]), 1, 1e-9, "the rise on the hill");
    near(riseOf(5, ["land"]), 0, 1e-9, "the rise beside it");
  });

  test("keeps its own rise where it names no body with a ground, or lies in another frame", (): void => {
    near(riseOf(0, ["cart"]), 0, 1e-9, "the rise without a ground");
    near(riseOf(0, ["land"], onBody("land")), 0, 1e-9, "the rise in the frame of the land");
  });

  test("reports uncalculated and keeps flat height when a route names a hanging rope bridge", (): void => {
    const { way, rise, told } = layFirstWay(stageRopeBridge({ depth: 0.2, from: -3, to: 0 }));
    assert.equal(way.course.heights, null);
    near(rise, 0, 1e-12, "the rise without hanging-cord simulation");
    assert.deepEqual(told.map(({ kind, value }) => [kind, value]), [["uncalculated", "bridge"]]);
  });
});
