import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { readPose } from "./readPose";

test("one bearer sweep serves riders on different moving links", () => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "riders", end: atMoment("end"),
    bodies: ["rail", "one", "two"].map((id) => placeBody(id, createRowRig(id, ["a", "b"]))),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...["one", "two"].map((id, index) => ({
        type: "relation" as const, id: "carry" + id, during: spanOf(atMoment("begin"), atMoment("end")),
        a: onBody("rail", index === 0 ? "aLink" : "bLink"), b: onBody(id), meet: "frames" as const, hold: {},
      })),
    ],
  });
  const interval = { start: 0, end: 1 };
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map(({ id }, body) => ({
    body, interval, holder: staging.statements.findIndex(({ statement }) => statement.id === "carry" + id),
    still: new Float64Array(2), place: standCurve("place", [0, 0, 1], interval),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [10, 30].map((rate) => ({
      kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, rate, 0, 0),
    })),
  }));
  let sweeps = 0;
  const ask = (bodies: number[]) => acceptStaged(readPose({
    staging, pieces, bodies, second: 0.5, side: "right",
    passes: { sweepTree: (props) => { ++sweeps; return passes.sweepTree(props); } },
  })).bodies;
  const expected = [...ask([2]), ...ask([1])];
  assert.notDeepEqual(expected[0]!.velocity, expected[1]!.velocity);
  assert.equal(sweeps, 2);
  sweeps = 0;
  assert.deepEqual(ask([2, 1]), expected);
  assert.ok(sweeps <= 1, String(sweeps));
});

test("only the joints above the links that are asked, or that bear something asked, are read", (): void => {
  const { passes, staging } = timeStaging({
    ...TRIAL_SETTING, id: "rows", end: atMoment("end"),
    bodies: ["bearer", "load"].map((id) => placeBody(id, createRowRig(id, ["a", "b", "c", "d"]))),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "relation", id: "carries", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("bearer", "bLink"), b: onBody("load"), meet: "frames", hold: {} },
    ],
  });
  const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const carries: number = staging.statements.findIndex(({ statement }) => statement.type === "relation");
  const read: Set<string> = new Set();
  // Hinge number n of each body turns by 10 (n + 1) degrees in the second.
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map(({ id, rig }, body) => ({
    body, interval: life, holder: id === "load" ? carries : -1, still: new Float64Array(4),
    place: standCurve("place", [0, 0, 1], life), attitude: standCurve("attitude", [0, 0, 0, 1], life),
    coordinates: rig.coordinates.map((_, number): IAutoMovieStagedCurve => {
      const coefficients: Float64Array = Float64Array.of(0, 10 * (number + 1), 0, 0);
      return { kind: "scalar", width: 1, times: Float64Array.of(0, 1), get coefficients() { read.add(`${id} ${number}`); return coefficients; } };
    }),
  }));
  const [bearer, load] = ["bearer", "load"].map((id) => staging.bodies.findIndex((one) => one.id === id)) as [number, number];
  const link = (body: number, id: string): number => staging.bodies[body]!.rig.links.findIndex((one) => one.id === id);
  const ask = (bodies: readonly number[], links?: ReadonlyMap<number, readonly number[] | null>): { readonly names: readonly string[]; readonly pose: IAutoMovieResolvedPose } => {
    read.clear();
    const pose = acceptStaged(readPose({ passes, staging, pieces, bodies, ...(links && { links }), second: 0.5, side: "right" }));
    return { names: [...read].sort(), pose };
  };
  const all = ask([bearer, load]);
  assert.equal(all.names.length, 8);

  const chain = ask([load], new Map([[load, [link(load, "aLink")]]]));
  assert.deepEqual(chain.names, ["bearer 0", "bearer 1", "load 0"]);
  assert.deepEqual(Array.from(chain.pose.bodies[0]!.values), [5, 0, 0, 0]);
  // The load hangs at the same place, whatever else is read of its bearer.
  assert.deepEqual(chain.pose.bodies.map(({ root, velocity }) => ({ root, velocity })), all.pose.bodies.filter(({ body }) => body === load).map(({ root, velocity }) => ({ root, velocity })));

  // A bearer that is asked itself adds the chain of its load, and one that is asked whole stays whole.
  assert.deepEqual(ask([bearer, load], new Map([[bearer, [link(bearer, "aLink")]], [load, []]])).names, ["bearer 0", "bearer 1"]);
  assert.deepEqual(ask([bearer, load], new Map([[load, []]])).names, ["bearer 0", "bearer 1", "bearer 2", "bearer 3"]);
});
