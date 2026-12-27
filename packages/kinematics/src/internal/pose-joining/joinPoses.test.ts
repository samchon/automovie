import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import { foldAll } from "../leg-solving/foldAll";
import { SIX_LEGGED_RIG } from "../test/SIX_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createRowRig } from "../test/trial/createRowRig";

test("a stationary joint stop cancels a single cubic but keeps a bend and the other rate at a cut", () => {
  const rig = createRowRig("arm", ["elbow"]);
  const { staging } = relateBodies({ bodies: [{ rig }], relations: [], end: 1 });
  const passes = bindPasses();
  const interval = { start: 0, end: 1 };
  const pose = (value: number, rate: number): IAutoMovieResolvedPose => ({
    bodies: [{ body: 0, root: TRIAL_ORIGIN, velocity: null,
      values: Float64Array.of(value), rates: Float64Array.of(rate) }],
  });
  const play = (curve: IAutoMovieStagedCurve, stop: number, arriving: number) => {
    const base = [{
      body: 0, interval, holder: -1, still: Float64Array.of(0), coordinates: [curve],
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    }];
    const joined = acceptStaged(AutoMovieKinematicsPoseJoining.join({
      staging, base, holders: Int32Array.of(-1),
      ends: [{ type: "kept" }, { type: "kept" }],
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      knots: [
        { second: 0, before: null, after: pose(0, 0) },
        { second: 0.25, before: null, after: pose(stop, 0) },
        { second: 0.8, before: pose(stop, arriving), after: pose(stop, -3) },
        { second: 1, before: null, after: pose(0, 0) },
      ],
    }));
    const pieces = acceptStaged(foldAll({ passes, staging }, base, joined));
    return (second: number, side: "left" | "right" = "right") =>
      acceptStaged(readPose({ passes, staging, pieces, bodies: [0], second, side })).bodies[0]!;
  };
  const single: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 24, -11.1, 5.7),
  };
  for (const sign of [1, -1]) {
    const stop = sign * 170;
    const at = play(single, stop, 0);
    for (const second of [0.25, 0.37, 0.62, 0.8]) {
      const body = at(second, second === 0.8 ? "left" : "right");
      assert.equal(body.values[0], stop);
      assert.equal(Math.abs(body.rates![0]!), 0);
    }
    assert.equal(at(0.8).rates![0], -3);
    const moving = play(single, stop, sign * 2);
    assert.ok(sign * moving(0.62).values[0]! < 170);
    const bent = play({
      ...single, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 0, -12, 16, -1, 0, 12, -16),
    }, stop, 0);
    assert.notEqual(bent(0.5).values[0], stop);
  }
});

test("a correction crosses half a turn on the same short arc as a free root", () => {
  const { staging } = relateBodies({ bodies: [{ rig: SIX_LEGGED_RIG }], relations: [], end: 1 });
  const passes = bindPasses();
  const zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 1 };
  const still = Float64Array.from(staging.bodies[0]!.rig.coordinates, (one) => one.rest);
  const base = [{
    body: 0, interval, holder: -1, still, coordinates: Array.from(still, () => null),
    place: standCurve("place", [0, 0, 0], interval),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }];
  const pose = (degrees: number, sign: number): IAutoMovieResolvedPose => {
    const half = AutoMovieGeometryMath.radians(degrees / 2);
    const rotation = { x: sign * AutoMovieGeometryMath.sin(half), y: 0, z: 0, w: sign * AutoMovieGeometryMath.cos(half) };
    return { bodies: [{
      body: 0, root: { position: zero, rotation }, velocity: { linear: zero, angular: zero },
      values: still, rates: new Float64Array(still.length),
    }] };
  };
  for (const degrees of [119, 121])
    for (const sign of [-1, 1])
      for (const under of [null, base]) {
        const joined = acceptStaged(AutoMovieKinematicsPoseJoining.join({
          staging, base: under, holders: Int32Array.of(-1),
          ends: [{ type: "kept" }, { type: "kept" }],
          unknowns: [{ body: 0, root: true, coordinates: new Int32Array() }],
          knots: [
            { second: 0, before: null, after: pose(degrees, 1) },
            { second: 1, before: null, after: pose(-degrees, sign) },
          ],
        }));
        const pieces = under ? acceptStaged(foldAll({ passes, staging }, under, joined)) : joined;
        const middle = acceptStaged(readPose({ passes, staging, pieces, bodies: [0], second: 0.5, side: "right" }));
        const { x, w } = middle.bodies[0]!.root.rotation;
        assert.ok(Math.abs(x) > 0.999999 && Math.abs(w) < 1e-12, JSON.stringify({ degrees, sign, x, w }));
      }
});
