import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { findPieces } from "../pose-joining/findPieces";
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

test("a new joint clock shares its piece across a cut after the first clock misses", () => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "clocks", end: atMoment("end"),
    bodies: [placeBody("rail", createRowRig("rail", ["a", "b", "c", "d", "e"]))],
    statements: [momentAt("begin", 0), momentAt("end", 3)],
  });
  const interval = { start: 0, end: 3 };
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(2, 3, 0, 0, 9, -2, 0, 0),
    terminal: Float64Array.of(17),
  };
  const earlier = {
    ...curve, times: Float64Array.of(0, 0.5, 1, 3),
    coefficients: Float64Array.of(1, 0, 0, 0, 4, 2, 0, 0, 8, 1, 0, 0),
  };
  let probes = 0;
  const watched = {
    ...curve,
    times: new Proxy(Float64Array.of(0.5, 1, 3), {
      get(target, key) {
        if (key !== "length") ++probes;
        return Reflect.get(target, key, target);
      },
    }),
  };
  const single = { ...curve, times: Float64Array.of(0, 3), coefficients: Float64Array.of(-0, -0, -0, -0) };
  const repeated = { ...curve, repeats: { count: 2, rise: Float64Array.of(20) } };
  const ask = (second: number, side: "left" | "right", coordinates: IAutoMovieStagedCurve[]) => {
    probes = 0;
    return acceptStaged(readPose({
      staging, passes, bodies: [0], second, side,
      pieces: [{
        body: 0, interval, holder: -1, still: new Float64Array(5), coordinates,
        place: standCurve("place", [0, 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      }],
    })).bodies[0]!;
  };
  const rows = [earlier, curve, single, repeated, watched];
  const end = ask(2, "right", rows);
  assert.deepEqual(end.values, Float64Array.of(9, 17, 0, 22, 7));
  assert.deepEqual(end.rates, Float64Array.of(1, 0, -0, 3, -2));
  const alternating = ask(1, "right", [earlier, curve, earlier, watched, repeated]);
  assert.deepEqual(alternating.values, Float64Array.of(8, 9, 8, 9, 9));
  assert.deepEqual(alternating.rates, Float64Array.of(1, -2, 1, -2, -2));
  for (const side of ["right", "left"] as const) {
    // Asked first, the watched clock needs a search beyond its two bracket knots.
    const control = ask(1, side, [watched, curve, single, repeated, earlier]);
    assert.ok(probes > 2);
    const pose = ask(1, side, rows);
    assert.ok(probes <= 2, String(probes));
    assert.deepEqual(pose.values, side === "left"
      ? Float64Array.of(5, 5, 0, 5, 3.5) : Float64Array.of(8, 9, 0, 9, 9));
    assert.deepEqual(pose.rates, side === "left"
      ? Float64Array.of(2, 3, -0, 3, 3) : Float64Array.of(1, -2, -0, -2, -2));
    assert.ok(Object.is(control.values[0], pose.values[4]));
    assert.ok(Object.is(control.rates![0], pose.rates![4]));
  }
});

test.each([
  { link: "root", deep: false },
  { link: "aLink", deep: false },
  { link: "aLink", deep: true },
])("prepared singleton on $link keeps sweep inputs independent (deeper bearer: $deep)", ({ link, deep }) => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "carried", end: atMoment("end"),
    bodies: ["base", "bearer", "rider"].map((id) => placeBody(id, createRowRig(id, ["a", "b"]))),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "relation", id: "lift", during: spanOf(atMoment("begin"), atMoment("end")),
        a: onBody("base", "bLink"), b: onBody("bearer"), meet: "frames", hold: {} },
      { type: "relation", id: "carry", during: spanOf(atMoment("begin"), atMoment("end")),
        a: link === "root" ? onBody("bearer") : onBody("bearer", link), b: onBody("rider"), meet: "frames", hold: {} },
    ],
  });
  const bodyOf = (id: string): number => staging.bodies.findIndex((one) => one.id === id);
  const base = bodyOf("base");
  const bearer = bodyOf("bearer");
  const rider = bodyOf("rider");
  const interval = { start: 0, end: 1 };
  let riderReads = 0;
  const pieces: IAutoMovieResolvedPieces[] = staging.bodies.map(({ id }, body) => {
    const relation = id === "rider" ? "carry" : id === "bearer" && deep ? "lift" : null;
    const place = standCurve("place", [0, 0, 1], interval);
    return {
      body, interval, still: new Float64Array(2),
      holder: relation === null ? -1 : staging.statements.findIndex(({ statement }) => statement.id === relation),
      place: body !== rider ? place : { ...place, get coefficients() { ++riderReads; return place.coefficients; } },
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [10, 30].map((rate): IAutoMovieStagedCurve => ({
        kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, rate, 0, 0),
      })),
    };
  });
  const props = { staging, pieces, bodies: [rider], second: 0.5, side: "right" } as const;
  const ordinary = readPose({ ...props, passes });
  const expected = acceptStaged(ordinary).bodies;
  assert.deepEqual(expected.map((one) => one.body), [rider]);
  assert.deepEqual(expected[0]!.values, Float64Array.of(5, 15));
  const { at } = findPieces.prepare(pieces);
  const failure = {
    success: false, value: null,
    errors: [stagingFinding({
      kind: "missing", segments: ["bodies", bearer], value: null,
      expected: "A bearer frame", reason: "The sweep refused this frame.", fix: "Supply the frame.",
    })],
  } as const;
  const retained: Parameters<typeof passes.sweepTree>[0][] = [];
  const ask = (fail: boolean, nested = false): ReturnType<typeof readPose> => {
    const lookups: number[] = [];
    const sweeps: number[] = [];
    riderReads = 0;
    const result = readPose({
      ...props,
      framePieces(body, second, side) {
        lookups.push(body);
        assert.equal(second, props.second);
        assert.equal(side, props.side);
        return at(body, second, side);
      },
      passes: {
        sweepTree(input) {
          const { pose, want } = input;
          sweeps.push(pose.body);
          if (pose.body === bearer) {
            retained.push(input);
            const index = link === "root" ? 0 : staging.bodies[bearer]!.rig.links.findIndex((one) => one.id === link);
            assert.deepEqual(want, { links: Int32Array.of(index), velocities: true });
            assert.deepEqual(pose.values, Float64Array.of(link === "root" ? 0 : 5, 0));
            assert.deepEqual(pose.rates, Float64Array.of(link === "root" ? 0 : 10, 0));
            if (fail) return failure;
            if (nested) assert.deepEqual(ask(false), ordinary);
          }
          return passes.sweepTree(input);
        },
      },
    });
    assert.deepEqual(lookups, deep ? [rider, bearer, base] : [rider, bearer]);
    assert.deepEqual(sweeps, deep ? [base, bearer] : [bearer]);
    if (fail) assert.equal(riderReads, 0);
    return result;
  };
  const first = ask(false, true);
  assert.deepEqual(first, ordinary);
  assert.equal(ask(true), failure);
  const retry = ask(false);
  assert.deepEqual(retry, ordinary);
  const buffers = retained.flatMap(({ pose, want }) =>
    [pose.values.buffer, pose.rates!.buffer, want.links!.buffer]);
  // Outer, nested, refused and retried sweeps each own three buffers.
  assert.equal(new Set(buffers).size, 12);
  retained[0]!.pose.values.fill(99);
  retained[0]!.pose.rates!.fill(99);
  retained[0]!.want.links!.fill(99);
  assert.deepEqual(retained[1], retained[2]);
  assert.deepEqual(retained[1], retained[3]);
  assert.deepEqual(pieces[bearer]!.still, Float64Array.of(0, 0));
  assert.deepEqual(first, ordinary);
  assert.deepEqual(retry, ordinary);
});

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
