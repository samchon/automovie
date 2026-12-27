import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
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
