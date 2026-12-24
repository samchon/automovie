import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";

/** The measures that the counter reads, of an invented adult and an invented child, metres. */
const ADULT = {
  shoulderHeight: 1.4, shoulderHalfWidth: 0.17, upperArm: 0.3, forearm: 0.25, hand: 0.19, footLength: 0.26, heel: 0.06,
} as IAutoMovieBodyMeasure;
/** The adult with shoulders so high that the straight arm ends above the counter. */
const TALL: IAutoMovieBodyMeasure = { ...ADULT, shoulderHeight: 1.7 };
const CHILD = {
  shoulderHeight: 0.98, shoulderHalfWidth: 0.12, upperArm: 0.22, forearm: 0.18, hand: 0.13, footLength: 0.18, heel: 0.04,
} as IAutoMovieBodyMeasure;

describe("SceneBuild.counter", () => {
  test("lays a thing ahead of the shoulder that takes it, for any body, hand, place and heading", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const measure of [ADULT, CHILD, TALL])
        for (const [x, z, yaw] of [[0, 0, 0], [2, -3, 90], [-1, 4, 215]] as const) {
          const [stand, left, right] = SceneBuild.counter("stand", { x, z, yaw, measure }, [
            { subject: "left", producer: "createRemote", side: "left" },
            { subject: "right", producer: "createRemote" },
          ], compiler);
          assert.ok(stand && left && right);
          const [sin, cos] = [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
          /** A placed object in the person's own frame. */
          const seen = (thing: typeof stand) => ({
            ahead: (thing.x - x) * sin + (thing.z - z) * cos,
            left: (thing.x - x) * cos - (thing.z - z) * sin,
          });
          const toes = measure.footLength - measure.heel;
          for (const [thing, side] of [[left, 1], [right, -1]] as const) {
            const { ahead, left: aside } = seen(thing);
            // Sums of a few numbers below 10 m round by less than a picometre.
            assert.ok(Math.abs(aside - side * measure.shoulderHalfWidth) < 1e-12);
            assert.ok(ahead > toes && ahead < seen(stand).ahead);
            assert.equal(thing.yaw, yaw);
            assert.ok(thing.y! > 0);
          }
          assert.ok(Math.abs(seen(stand).left) < 1e-12);
          assert.equal(stand.yaw, yaw + 180);
        }
    } finally {
      compiler.close();
    }
  });
});

describe("SceneBuild.before", () => {
  test("stands the front edge of any table as far ahead of any person as it is told", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const kind of ["counter", "bar", "dining", "desk", "coffee", "workbench"])
        for (const measure of [ADULT, CHILD])
          for (const [x, z, yaw] of [[0, 0, 0], [2, -3, 90], [-1, 4, 215]] as const) {
            const table = SceneBuild.object("table", "createTable", kind, 7, 7, 30, 0, { mass: 40 });
            const toes = measure.footLength - measure.heel;
            const [sin, cos] = [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
            for (const [stand, distance, left] of [
              [{}, toes + 0.03, 0],
              [{ gap: 0.1, left: 0.4 }, toes + 0.1, 0.4],
              [{ distance: 0.5, left: -0.2 }, 0.5, -0.2],
            ] as const) {
              const placed = SceneBuild.before(table, { x, z, yaw, measure }, stand, compiler);
              const edge = prepareTabletop(placed, compiler).at(0, 0);
              // Sums and turns of a few numbers below 10 m round by less than a picometre.
              assert.ok(Math.abs((edge.x - x) * sin + (edge.z - z) * cos - distance) < 1e-12);
              assert.ok(Math.abs((edge.x - x) * cos - (edge.z - z) * sin - left) < 1e-12);
              assert.equal(placed.subject, "table");
            }
          }
    } finally {
      compiler.close();
    }
  });
});
