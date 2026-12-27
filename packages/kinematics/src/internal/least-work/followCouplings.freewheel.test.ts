import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";

test.each([400, -400])("a crank turning %i degrees drives a free wheel only forward, across a full turn", (angle) => {
  const rig: IAutoMovieRig = {
    ...drawRig([-1, 0, 0], () => ({ range: null })),
    couplings: [{
      id: "freewheel0", type: "table", leader: { of: "j1" }, follower: { of: "j2" },
      repeats: true, at: "engaged", oneWay: { toward: "greater" },
      rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 720 }],
    }],
  };
  const { staging, schedule } = stageBases([rig], [[]], [{
    from: 0, to: 4, keys: [0, 100, 200, 300, 400].map((value, second) =>
      [second, [{ of: "j1", value: angle > 0 ? value : -value }]] as const),
  }], 4);
  const { engageTies, carryTies } = AutoMovieGeometryRigRoomOperations;
  const body = staging.bodies[0]!;
  const engaged = engageTies(body.rig, carryTies(body.rig, null, [0, 0]));
  const [laid] = acceptStaged(AutoMovieKinematicsBaseLaying.lay({
    staging: { ...staging, bodies: [{ ...body, rig: engaged }] }, schedule, carried: [],
  }));
  assert.ok(laid);
  const read = (index: number, second: number) => {
    const curve = laid.coordinates[index];
    return curve ? evaluateStagedCurve(curve, second)[0]! : laid.still[index]!;
  };
  for (const second of [0, 1, 2, 3, 4]) {
    const crank = angle * second / 4;
    assert.ok(Math.abs(read(0, second) - crank) <= 1e-6);
    assert.ok(Math.abs(read(1, second) - Math.max(0, 2 * crank)) <= 1e-6);
  }
});
