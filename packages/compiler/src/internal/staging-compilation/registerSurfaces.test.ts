import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsSurfacePreparing } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { createCartRig } from "../test/trial/createCartRig";
import { borrowSurfaces } from "./borrowSurfaces";
import { registerPasses } from "./registerPasses";
import { registerSurfaces } from "./registerSurfaces";

type IBody = { readonly id: string; readonly rig: IAutoMovieResolvedRig } & AutoMovieKinematicsSurfacePreparing.ISurfaces;

test.each([false, true])("equal supplied digests distinguish line and gap loans in reverse order %s", (reverse) => {
  const admit = (id: string, steers: boolean) => {
    const result = AutoMovieKinematicsRigAdmission.admit({ rig: createCartRig("cart", [{ id, steers }]) });
    assert.ok(result.success);
    return { ...result.value, digest: "same" };
  };
  const rear = admit("rear", false);
  const front = admit("front", true);
  const rigs = reverse ? [front, rear, front] : [rear, front, rear];
  const calls: string[] = [];
  const db = createDatabase({
    observe({ type, name }) {
      if (type === "execute" && (name === "stagingCompilation.lines" || name === "stagingCompilation.gaps"))
        calls.push(name);
    },
  });
  try {
    const prepare = registerSurfaces(AutoMovieCompilerRecording.create({ registry: db }));
    const loans = borrowSurfaces();
    const bodies: IBody[] = rigs.map((rig, i) => ({ rig: structuredClone(rig), id: String(i) }));
    const stage = prepare(loans.read)({ bodies });
    for (const rows of [stage.bodies, [...stage.bodies].reverse()]) {
      const actual = read(db, (context) => loans.during(context, () =>
        rows.map((body) => [body.lines!().map(({ link }) => link), [...body.gaps!().keys()]])));
      const direct = rows.map(({ rig }) => [
        AutoMovieKinematicsSurfacePreparing.lines(rig).map(({ link }) => link),
        [...AutoMovieKinematicsSurfacePreparing.gaps(rig).keys()],
      ]);
      assert.notDeepEqual(direct[0]![0], direct[1]![0]);
      assert.notDeepEqual(direct[0]![1], direct[1]![1]);
      assert.deepEqual(actual, direct);
      assert.equal(calls.length, 4);
    }
  } finally {
    db.close();
  }
});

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

test.each([8, 16])("only distinct requested surfaces of %i bodies are borrowed in each pose", (count) => {
  const calls: string[] = [];
  const db = createDatabase({
    observe({ name, type }) {
      if ((type === "execute" || type === "reuse") &&
          (name === "stagingCompilation.lines" || name === "stagingCompilation.gaps"))
        calls.push(name);
    },
  });
  try {
    const admit = (wheel: string) => {
      const result = AutoMovieKinematicsRigAdmission.admit({ rig: createCartRig("cart", [{ id: wheel }]) });
      assert.ok(result.success);
      return result.value;
    };
    const rear = admit("rear");
    const front = admit("front");
    const records = AutoMovieCompilerRecording.create({ registry: db });
    const loans = borrowSurfaces();
    const prepare = registerSurfaces(records);
    const costs: number[][] = [];
    for (const edit of [false, true, false]) {
      const bodies: IBody[] = Array.from({ length: count }, (_, i) => ({
        id: String(i), rig: i === count - 1 && edit ? front : i % 2 ? rear : structuredClone(rear),
      }));
      const stage = prepare(loans.read)({ bodies });
      assert.equal(calls.length, 0);
      const check = (rows: readonly IBody[]) => {
        for (const body of rows) {
          const lines = body.lines!();
          assert.equal(lines, body.lines!());
          assert.deepEqual(lines.map(({ link }) => link),
            AutoMovieKinematicsSurfacePreparing.lines(body.rig).map(({ link }) => link));
        }
        assert.ok(!calls.includes("stagingCompilation.gaps"));
        for (const body of rows)
          assert.deepEqual(body.gaps!(), AutoMovieKinematicsSurfacePreparing.gaps(body.rig));
        costs.push(["lines", "gaps"].map((name) =>
          calls.filter((call) => call === `stagingCompilation.${name}`).length));
        calls.length = 0;
      };
      read(db, (context) => check(prepare(context)({ bodies }).bodies));
      for (const rows of [stage.bodies, [...stage.bodies].reverse()]) {
        read(db, (context) => loans.during(context, () => check(rows)));
        assert.throws(() => rows[0]!.lines!(), /outside a pose/);
      }
    }
    read(db, (context) => {
      const bodies: IBody[] = [front, rear].map((rig, index) => ({
        id: String(index), rig: { ...rig, digest: "" },
      }));
      const unused = {
        ...rear,
        get digest(): string { throw new Error("unrequested surface"); },
      };
      const rows: readonly IBody[] = prepare(context)({
        bodies: [...bodies, { id: "unused", rig: unused }],
      }).bodies;
      assert.deepEqual(rows.slice(0, 2).map((body) => [...body.gaps!().keys()]),
        [["frontTyre"], ["rearTyre"]]);
      assert.deepEqual(calls, ["stagingCompilation.gaps", "stagingCompilation.gaps"]);
    });
    assert.deepEqual(costs, [1, 2, 1].flatMap((n) => [[n, n], [n, n], [n, n]]));
  } finally {
    db.close();
  }
});
