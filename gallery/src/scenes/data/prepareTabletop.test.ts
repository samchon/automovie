import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

/** Sums and turns of a few numbers below 10 m round by less than a picometre. */
const ROUNDING: number = 1e-12;

const HEIGHT: number = 0.8;
const DEPTH: number = 0.6;

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) < ROUNDING, `${axis} ${actual[axis]} is not ${expected[axis]}`);
}

test("a place on a top follows the table that is moved, raised and turned", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [x, y, z, yaw] of [[0, 0, 0, 180], [2, 0.5, -3, 90], [-1, 0, 4, 215]] as const) {
      const table: IPlaygroundComposition.IObject =
        SceneBuild.object("table", "createTable", "counter", x, z, yaw, y, { length: 1.8, depth: DEPTH, height: HEIGHT, mass: 65 });
      const top = prepareTabletop(table, compiler);
      // The person at the front edge looks against the table's own +Z, so their left is its -X.
      const [sin, cos] = [Math.sin((yaw * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180)];
      const [side, ahead] = [-0.3, DEPTH / 2 - 0.1];
      const place: IAutoMovieVector3 = {
        x: x + side * cos + ahead * sin,
        y: y + HEIGHT + 0.02,
        z: z - side * sin + ahead * cos,
      };
      close(top.at(0.3, 0.1, 0.02), place);
      close(top.target(0.3, 0.1, 0.02).transform.position, place);
      close(top.lay({ subject: "thing", producer: "createRemote" }, 0.3, 0.1, 0.02) as IAutoMovieVector3, place);
    }
  } finally {
    compiler.close();
  }
});

test("a thing on a top turns with the table", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const table = SceneBuild.object("table", "createTable", "counter", 1, 2, 90, 0, { length: 1.8, mass: 65 });
    const top = prepareTabletop(table, compiler);
    assert.equal(top.lay({ subject: "thing", producer: "createRemote", yaw: 180 }, 0, 0.1).yaw, 90);
    // A thing that lies with its +Y ahead of the person points along their heading, 270 degrees.
    const { rotation } = top.lay({
      subject: "tool", producer: "createHammer", rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    }, 0, 0.1);
    assert.ok(rotation);
    close(sceneFrame.rotateVector(rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 });
  } finally {
    compiler.close();
  }
});
