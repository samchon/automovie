import type { IAutoMovieResolvedRig } from "@automovie/interface";
import type { AutoMovieKinematicsSurfacePreparing } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { createCartRig } from "../test/trial/createCartRig";
import { registerPasses } from "./registerPasses";

type IBody = { readonly id: string; readonly rig: IAutoMovieResolvedRig } & AutoMovieKinematicsSurfacePreparing.ISurfaces;

test("the prepared solids of a rig are kept once for all bodies and requests, and no caller's body is changed", (): void => {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  /** What bodies with these wheels are given in one request. */
  const ask = (wheels: readonly string[]) => read(db, (context) => {
    const passes = register(context);
    const bodies: readonly IBody[] = wheels.map((wheel, index) => {
      const admitted = passes.admitRig(wheel, { rig: createCartRig("cart", [{ id: wheel }]) });
      assert.ok(admitted.success);
      return { id: `${index}`, rig: admitted.value };
    });
    const stage = passes.prepareSurfaces({ bodies });
    assert.ok(bodies.every((body) => body.lines === undefined && body.gaps === undefined));
    assert.deepEqual(stage.bodies.map(({ id }) => id), bodies.map(({ id }) => id));
    return stage.bodies.map(({ lines, gaps }) => ({ lines: lines!(), gaps: gaps!() }));
  });

  const [one, same, other] = ask(["rear", "rear", "front"]);
  assert.equal(one!.gaps, same!.gaps);
  assert.equal(one!.lines, same!.lines);
  assert.notEqual(one!.gaps, other!.gaps);
  assert.deepEqual([...one!.gaps.keys(), ...other!.gaps.keys()], ["rearTyre", "frontTyre"]);
  assert.equal(one!.lines.length, 1);

  const [again] = ask(["rear"]);
  assert.equal(again!.gaps, one!.gaps);
  assert.equal(again!.lines, one!.lines);
  db.close();
});
