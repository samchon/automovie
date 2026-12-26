import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import { AutoMovieKinematicsLoadReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { createDatabase } from "../internal/records/createDatabase";
import { read } from "../internal/test/read";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "./AutoMovieCompilerStagingCompilation";

const still = { x: 0, y: 0, z: 0, w: 1 };
const block = (id: string, size: number): IAutoMovieRig => ({
  type: "rig", id, materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{
    id: "block",
    mass: { mass: 2, centre: { x: 0, y: size, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: size, y: size, z: size }, transform: { position: { x: 0, y: size, z: 0 }, rotation: still } }],
  }],
  sites: [
    { id: "under", on: { type: "link", id: "block", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, surface: { type: "point" }, material: "wood" },
    { id: "over", on: { type: "link", id: "block", frame: { position: { x: 0, y: 2 * size, z: 0 }, rotation: still } }, surface: { type: "point" }, material: "wood" },
  ],
});
const at = (id: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id });
const carries: IAutoMovieStaging = {
  type: "staging", id: "carries", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: at("stop"),
  bodies: [
    { id: "below", rig: block("below", 0.5), fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
    { id: "above", rig: block("above", 0.1), start: { in: { type: "body", body: "below", frame: "over" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
  ],
  statements: [
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    { type: "instant", id: "stop", at: { type: "second", second: 2 } },
    {
      type: "path", id: "moves", during: { type: "interval", from: at("start"), to: at("stop") }, pace: { type: "eased" },
      course: { type: "points", frame: { type: "body", body: "below" }, in: { type: "world" }, points: [{ place: { x: 1, y: 0, z: 0 } }], attitude: { type: "free" } },
    },
    {
      type: "relation", id: "stands", during: { type: "interval", from: at("start"), to: null }, meet: "frames", lead: 1,
      a: { type: "body", body: "below", frame: "over" }, b: { type: "body", body: "above", frame: "under" }, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    },
  ],
};

describe("Compilation of a staging", (): void => {
  const compile = (staging: IAutoMovieStaging, times = 1): readonly IAutoMovieStagingCompilation[] => {
    const db = createDatabase();
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const results = Array.from({ length: times }, () => read(db, (context) => run(context, { staging })));
    db.close();
    return results.map((result) => {
      assert.ok(result.success);
      return result.value;
    });
  };

  test("a body that is carried moves with what carries it", (): void => {
    const [compiled] = compile(carries);
    assert.equal(compiled?.motion.bodies[1]?.placements[0]?.type, "held");
    const answers = compiled?.report.statements.flatMap((statement) => statement.answers) ?? [];
    assert.ok(answers.length > 0 && answers.every((answer) => answer.outcome.type === "met"));
    assert.ok(compiled?.report.statements.every((statement) => statement.unread.length === 0));
  });

  test("what bears a body pushes with its weight, and nothing does where the relation does not hold", (): void => {
    const db = createDatabase();
    const { loads } = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const at = (second: number) => {
      const answer = read(db, (context) => loads(context, { staging: carries, second, side: "right" }));
      assert.ok(answer.success);
      return answer.value;
    };
    // The two kilograms are carried on the level, one metre above the ground.
    const [load, ...others] = at(1);
    assert.deepEqual(others, []);
    assert.ok(load?.type === "loaded");
    assert.ok(Math.abs(load.force.y - 2 * 9.81) < 0.02);
    assert.ok(Math.abs(load.point.y - 1) < 0.001);
    assert.deepEqual(at(5), [null]);
    db.close();
  });

  test("the same staging gives the same motion, in one session and in two", (): void => {
    const [first, second] = compile(carries, 2);
    const [other] = compile({ ...carries, statements: [...carries.statements].sort((one, two) => Number(one.type === "instant") - Number(two.type === "instant")) });
    assert.equal(first?.motion.digest, second?.motion.digest);
    assert.equal(first?.motion.digest, other?.motion.digest);
  });

  test("reading loads at multiple instants prepares the load reader once", (): void => {
    const db = createDatabase();
    const { loads } = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const origPrepare = AutoMovieKinematicsLoadReading.prepare.bind(
      AutoMovieKinematicsLoadReading,
    );
    let prepareCalls: number = 0;
    const spy = vi
      .spyOn(AutoMovieKinematicsLoadReading, "prepare")
      .mockImplementation((props) => {
        ++prepareCalls;
        return origPrepare(props);
      });
    try {
      const at = (second: number) => {
        const answer = read(db, (context) => loads(context, { staging: carries, second, side: "right" }));
        assert.ok(answer.success);
        return answer.value;
      };
      for (const second of [0.25, 0.5, 1, 1.5]) {
        const [load, ...others] = at(second);
        assert.deepEqual(others, []);
        assert.ok(load !== null && load !== undefined);
        if (second === 1) {
          assert.ok(load.type === "loaded");
          assert.ok(Math.abs(load.force.y - 2 * 9.81) < 0.02);
        }
      }
      assert.deepEqual(at(5), [null]);
      assert.equal(
        prepareCalls,
        1,
        `compiler loadReader must call AutoMovieKinematicsLoadReading.prepare once across 5 timestamps (got ${prepareCalls})`,
      );
    } finally {
      spy.mockRestore();
      db.close();
    }
  });
});
