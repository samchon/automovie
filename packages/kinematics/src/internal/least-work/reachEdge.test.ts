import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieMotionInterval, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IFinding } from "./IFinding";
import { reachEdge } from "./reachEdge";

/** The missed time of a block held at the origin from 1 s to 3 s, which is there at both edges, each with its own speed along Y. */
const reached = (
  [first, last]: readonly [number, number],
  missed: IAutoMovieMotionInterval,
  y: IAutoMovieDirections["y"] = { type: "held", value: 0 },
  edges: Pick<IAutoMovieStagingRelation, "begin" | "end"> = {},
): IAutoMovieMotionInterval =>
  withTimed({
    ...TRIAL_SETTING,
    id: "edge",
    end: atMoment("end"),
    bodies: [placeBody("block", createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), { place: TRIAL_ORIGIN })],
    statements: [
      momentAt("begin", 0), momentAt("on", 1), momentAt("off", 3), momentAt("end", 4),
      {
        type: "relation", id: "stays", during: spanOf(atMoment("on"), atMoment("off")), meet: "frames",
        a: TRIAL_WORLD, b: onBody("block"), hold: { y }, ...edges,
      },
    ],
  }, ({ staging, schedule, reads }) => {
    const statement: number = staging.statements.findIndex((one) => one.statement.id === "stays");
    const coefficients: Float64Array = new Float64Array(12);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4, 2, 0, first, 0, last);
    const interval = { start: 0, end: 4 };
    const props = {
      staging, schedule, reads, interval, clearances: [], wanted: [], last: null, masses: [],
      pieces: [{
        body: 0, interval, holder: -1,
        place: { kind: "place", width: 3, times: Float64Array.of(1, 3), coefficients },
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [], still: new Float64Array(0),
      }],
    } as unknown as AutoMovieKinematicsBaseChecking.IProps;
    const finding: IFinding = {
      statement, of: { type: "statement", statement: staging.statements[statement]!.address },
      bodies: Int32Array.of(0), interval: missed, worst: 2, weight: 2,
      cells: { first: 60, weights: Float64Array.of(2) }, remains: { value: 0.01, unit: "m" }, reads: [],
    };
    return reachEdge(props)(finding).interval;
  });

test("a missed time reaches the edge that a held frame passes at a wrong speed", (): void => {
  const missed = { start: 1.25, end: 2.75 };
  assert.deepEqual(reached([0, 1], missed), { start: 1.25, end: 3 });
  assert.deepEqual(reached([-1, 0], missed), { start: 1, end: 2.75 });
  assert.deepEqual(reached([1, 1], missed), { start: 1, end: 3 });
  // With the right speed at both edges nothing has to be mended there.
  assert.deepEqual(reached([0, 0], missed), missed);
});

test("a wrong speed at an edge counts by how far a cubic over the missed time strays with it", (): void => {
  // 4 v t / 27 is the tolerance of 0.005 m for t = 1.75 s at v = 0.01929 m/s.
  const missed = { start: 1.25, end: 2.75 };
  assert.deepEqual(reached([0, 0.019], missed), missed);
  assert.deepEqual(reached([0, 0.0195], missed), { start: 1.25, end: 3 });
  // Over a quarter of a second the same speed strays by a seventh of that.
  assert.deepEqual(reached([0, 0.0195], { start: 2.75, end: 2.9 }), { start: 2.75, end: 2.9 });
});

test("an edge stays where the statement lets the speed be", (): void => {
  const missed = { start: 1.25, end: 2.75 };
  assert.deepEqual(reached([1, 1], missed, { type: "bounded", least: 0, most: 0.01 }), missed);
  // The difference runs out over these seconds, so the hold begins and ends inside.
  assert.deepEqual(reached([1, 1], missed, undefined, { begin: { over: 0.1 }, end: { over: 0.1 } }), missed);
});
