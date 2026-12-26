import type {
  IAutoMovieStagedSample,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerMotionLoading } from "../../services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "../../services/AutoMovieCompilerMotionStoring";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

function compile(staging: IAutoMovieStaging): IAutoMovieStagingCompilation {
  const db: IDatabase = createDatabase();
  const run: AutoMovieCompilerStagingCompilation.ICompile = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => assert.fail("Every body states its rig in place."),
  });
  const compiled: ReturnType<typeof run> = read(db, (context) => run(context, { staging }));
  db.close();
  assert.ok(compiled.success, compiled.success ? "" : `${staging.id} is refused: ${JSON.stringify(compiled.errors)}`);
  return compiled.value;
}

function store(compilation: IAutoMovieStagingCompilation): Uint8Array {
  const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity: "one" });
  assert.ok(stored.success);
  return stored.value;
}

/** The cart carries its crate, an arm beside them turns, and of two events only one comes. */
function createCarryingDrive(): IAutoMovieStaging {
  const beyond = (metres: number): IAutoMovieStagingPredicate => ({
    type: "within", within: { least: metres },
    measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  });
  const comes = (id: string, metres: number): IAutoMovieStagingStatement => ({ type: "instant", id, at: { type: "event", that: beyond(metres) } });
  const drive: IAutoMovieStaging = createDrive([{
    type: "group", id: "beside",
    statements: [
      {
        type: "relation", id: "rides", during: spanOf(atMoment("begin")), meet: "frames",
        a: onBody("cart", "top"), b: onBody("crate", "under"), hold: { x: { type: "kept", at: atMoment("begin") } },
      },
      {
        type: "keys", id: "turns", body: "arm", pace: { type: "keyed" },
        keys: [
          { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
          { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 60 }] },
        ],
      },
      comes("arrives", 2),
      comes("passes", 9),
    ],
  }]);
  const place = { ...TRIAL_ORIGIN, position: { x: 3, y: 0, z: 0 } };
  // A fixed root stays where it is placed. Only one that is not fixed is held by a relation.
  const bodies = drive.bodies.map((body) => (body.id === "crate" ? { ...body, fixed: false } : body));
  return { ...drive, bodies: [...bodies, placeBody("arm", createReachRig("arm", ["y"], 1, 0), { place }, true)] };
}

describe("A compiled motion after it was stored and loaded", (): void => {
  test("it is the same in every row and plays", (): void => {
    const compiled: IAutoMovieStagingCompilation = compile(createCarryingDrive());
    const { motion }: IAutoMovieStagingCompilation = compiled;
    // The rows that the hand-written motions of the loading tests do not have.
    assert.deepEqual([...new Set(motion.curves.map(({ kind }) => kind))].sort(), ["attitude", "place", "scalar"]);
    assert.deepEqual([...new Set(motion.bodies.flatMap(({ placements }) => placements.map(({ type }) => type)))].sort(), ["free", "held"]);
    assert.equal(motion.relations.length, 1);
    assert.ok(motion.events.length > 0);
    assert.deepEqual(motion.groups?.map(({ statement }) => statement.path), [["beside"]]);
    assert.deepEqual(
      motion.instants.filter(({ statement }) => statement.path[0] === "beside").map(({ second }) => second === null),
      [false, true],
    );

    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: store(compiled), identity: "one" });
    assert.ok(loaded.success);
    assert.deepEqual(loaded.value, compiled);
    const [before, after]: readonly IAutoMovieStagedSample[] = [motion, loaded.value.motion].map((one) => {
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: one });
      assert.ok(player.success);
      return player.value.read({ second: 1.3, rates: true });
    });
    assert.deepEqual(after, before);
  });

  test("it takes no byte more when a barrier waits longer", (): void => {
    const bytes = (end: number): number => store(compile(createBarrierStaging({ end }))).length;
    assert.equal(bytes(100), bytes(10));
  });
});
