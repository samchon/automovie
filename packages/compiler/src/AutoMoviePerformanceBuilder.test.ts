import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionPerformance,
  IAutoMoviePropRef,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, AutoMoviePerformanceBuilder } from "./index";
import { box } from "./internal/test/box";
import { program } from "./internal/test/program";

const location: IAutoMovieCompilerLocation = { file: "coffee.ts", line: 1, column: 1 };

function staged(): AutoMoviePerformanceBuilder {
  return new AutoMoviePerformanceBuilder({ id: "coffee", location });
}

function heading(rotation: IAutoMovieQuaternion): number {
  return 2 * Math.atan2(rotation.y, rotation.w) * (180 / Math.PI);
}

function headings(performance: IAutoMovieMotionPerformance): number[] {
  return performance.performers.map(({ source }) => {
    assert.ok(source.type === "spawn");
    return Math.round(heading(source.frame.rotation) * 1e6) / 1e6;
  });
}

test("a staged performance is the declaration one writes by hand", () => {
  const stage = staged();
  const mug = stage.prop("mug", box(), { at: { x: 1, y: 0.7, z: 0 }, fixed: true });
  const action: IAutoMovieMotionPerformance.IAction = {
    id: "call", location, bindings: [], program: program("signal"),
  };
  stage.actor("ana", box(), { seed: "coffee", actions: [action] });
  const built = stage.build();
  assert.equal(mug, "mug");
  assert.deepEqual(built, {
    type: "performance", id: "coffee", location,
    props: [{
      id: "mug", location, subject: box(), fixed: true, points: {},
      frame: { position: { x: 1, y: 0.7, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    performers: [{
      id: "ana", location, seed: "coffee", actions: [action],
      source: {
        type: "spawn", subject: box(),
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }],
  });
  stage.actor("ben", box());
  assert.equal(built.performers.length, 1);
  assert.equal(stage.build().performers.length, 2);
});

test("a performer turns by yaw, toward a point and toward what is staged later", () => {
  const stage = staged();
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  stage.actor("yaw", box(), { at, yaw: 30 });
  stage.actor("point", box(), { at, facing: { x: 2, y: 5, z: 2 } });
  stage.actor("prop", box(), { at, facing: "mug" });
  stage.actor("other", box(), { at: { x: 0, y: 0, z: 3 }, facing: "yaw" });
  stage.prop("mug", box(), { at: { x: -1, y: 0, z: 0 } });
  assert.deepEqual(headings(stage.build()), [30, 45, -90, 180]);
});

test("a heading toward nothing is refused by name", () => {
  const missing = staged();
  missing.actor("ana", box(), { facing: "mug" });
  assert.throws(() => missing.build(), /"ana" faces "mug", which is not on the stage/u);
  const own = staged();
  own.actor("ana", box(), { facing: "ana" });
  assert.throws(() => own.build(), /"ana" faces its own place/u);
});

test("a prop's reference remembers the sites its model declares", () => {
  const phone: IAutoMovieModelDeclaration<"earpiece"> = {
    type: "model", id: "phone", name: "Phone", location, draw: { family: "phone", units: {} }, physics: null,
    parts: [{ id: "shell", shape: { type: "box", width: 0.07, height: 0.15, depth: 0.01 } }],
    sites: [{ id: "earpiece", kind: "surface", at: { part: "shell" } }],
  };
  const held: IAutoMoviePropRef<"earpiece"> = staged().prop("phone", phone);
  // @ts-expect-error The phone declares no brim.
  const worn: IAutoMoviePropRef<"brim"> = held;
  const plain: IAutoMoviePropRef<"brim"> = "hat";
  assert.deepEqual([held, worn, plain], ["phone", "phone", "hat"]);
});

test("a staged performance prepares as its declaration does, in a session that closes with its scope", () => {
  const stage = staged();
  stage.prop("mug", box(), { at: { x: 1, y: 0, z: 0 } });
  stage.actor("ana", box());
  let closed: AutoMovieCompiler;
  {
    using compiler = new AutoMovieCompiler();
    const film = stage.compile(compiler);
    const written = compiler.motion.author.prepare(stage.build());
    assert.ok(film.success && written.success);
    assert.deepEqual(film.value.interval, written.value.interval);
    assert.deepEqual(
      film.value.prop("mug", { filmSecond: 0 }),
      written.value.prop("mug", { filmSecond: 0 }),
    );
    closed = compiler;
  }
  const refused = closed.add(box());
  assert.ok(!refused.success);
  assert.equal(refused.errors[0].kind, "stale");
});
