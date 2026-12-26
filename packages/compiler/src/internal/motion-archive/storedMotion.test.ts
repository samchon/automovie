import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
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
import { createExcavatorPipe } from "../test/trial/createExcavatorPipe";
import { createHorseWalk } from "../test/trial/createHorseWalk";
import { createPersonGlass } from "../test/trial/createPersonGlass";

type Player = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;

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

function open(motion: IAutoMovieStagedMotion): Player {
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(prepared.success);
  return prepared.value;
}

describe("A compiled motion after it was stored and loaded", (): void => {
  const stagings: readonly IAutoMovieStaging[] = [
    createBarrierStaging(), createExcavatorPipe(1, "base"), createHorseWalk(1.655, "base"), createPersonGlass(1.75, 70, "base"),
  ];
  for (const staging of stagings)
    test(`${staging.id} is the same and plays the same to the last bit`, (): void => {
      const compiled: IAutoMovieStagingCompilation = compile(staging);
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes: store(compiled), identity: "one" });
      assert.ok(loaded.success);
      assert.deepEqual(loaded.value, compiled);
      const [before, after]: readonly Player[] = [compiled, loaded.value].map(({ motion }) => open(motion));
      const { start, end } = compiled.motion.interval;
      for (let i: number = 0; i < 1000; ++i)
        for (const side of ["left", "right"] as const satisfies readonly AutoMovieCompilerSide[]) {
          const asked: AutoMovieKinematicsMotionPlaying.IRead = { second: start + (i * (end - start)) / 999, side, rates: true };
          assert.deepEqual(after!.read(asked), before!.read(asked));
        }

      // A read is an answer of its own. The first one may be late, and no order changes another.
      const asked = Array.from({ length: 25 }, (_, i) => start + (i * (end - start)) / 24).flatMap((second) =>
        (["left", "right"] as const).map((side): AutoMovieKinematicsMotionPlaying.IRead => ({ second, side, rates: true })));
      const expected: readonly IAutoMovieStagedSample[] = asked.map((one) => before!.read(one));
      const backward: readonly number[] = asked.map((_, i) => asked.length - 1 - i);
      // 19 shares no factor with the 50 reads, so this order meets each once and jumps both ways.
      const scattered: readonly number[] = asked.map((_, i) => (i * 19) % asked.length);
      for (const order of [backward, scattered]) {
        const fresh: Player = open(loaded.value.motion);
        for (const i of order)
          for (const player of [fresh, before!, fresh])
            assert.deepEqual(player.read(asked[i]!), expected[i], `${asked[i]!.second} s ${asked[i]!.side}`);
      }

      // What a later staging would go on from: roots, holders, relations and their rates.
      for (const [second, side] of [[start, "right"], [start + (end - start) / 3, "left"], [end, "left"]] as const) {
        const live = AutoMovieKinematicsMotionPlaying.state({ motion: compiled.motion, second, side });
        assert.ok(live.success);
        assert.deepEqual(
          AutoMovieKinematicsMotionPlaying.state({ motion: loaded.value.motion, second, side }), live, `${second} s ${side}`,
        );
      }
    });
});

describe("A ball in the air beside a barrier", (): void => {
  const compiled = (end: number): IAutoMovieStagingCompilation => {
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: store(compile(createBarrierStaging({ end }))), identity: "one" });
    assert.ok(loaded.success);
    return loaded.value;
  };

  test("plays as the law of the fall and the declared angles say", (): void => {
    const { motion }: IAutoMovieStagingCompilation = compiled(10);
    const player: Player = open(motion);
    const bodyOf = (id: string, second: number) => {
      const body = player.read({ second }).bodies[motion.bodies.findIndex((one) => one.id === id)];
      assert.ok(body?.type === "present");
      return body;
    };
    const { gravity, tolerance }: IAutoMovieStaging = createBarrierStaging();
    const fall: number = -gravity.y;
    for (const second of [0, 0.3, 6 / fall, 1.2]) {
      // It begins at 1 m with 6 m/s upward.
      const height: number = 1 + 6 * second - (fall * second ** 2) / 2;
      assert.ok(Math.abs(bodyOf("ball", second).frames[1]! - height) <= tolerance.distance, `${second} s`);
    }
    for (const [second, angle] of [[0, 0], [2, 80], [7, 80], [10, 80]] as const)
      assert.ok(Math.abs(bodyOf("barrier", second).values[0]! - angle) <= tolerance.angle, `${second} s`);
  });

  test("takes no byte more when the barrier waits longer", (): void => {
    assert.equal(store(compiled(100)).length, store(compiled(10)).length);
  });
});
