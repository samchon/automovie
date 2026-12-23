import type {
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "../internal/database";
import { box } from "../internal/test/box";
import { read } from "../internal/test/read";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "./AutoMovieCompilerRigReading";

const location = { file: "crate.ts", line: 1, column: 1 };
const lever: IAutoMovieRig = {
  type: "rig", id: "lever", location, links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
  joints: [{
    id: "pivot", parent: "post", child: "arm",
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -40, most: 40 }, rest: 0 }] },
  }],
};

describe("The rig of a declaration", (): void => {
  const readRig = (nodes: readonly IAutoMovieDeclaration[], target: IAutoMovieDeclaration["type"], id: string): IAutoMovieStagingResult<IAutoMovieRig> => {
    const db = createDatabase();
    assert.ok(db.submit("", nodes).success);
    const run = AutoMovieCompilerRigReading.install({ records: AutoMovieCompilerRecording.create({ registry: db }) });
    const result = read(db, (context) => run(context, { type: "reference", target, id, location }));
    db.close();
    return result;
  };

  test("a declared rig keeps its links and joints", (): void => {
    const result = readRig([lever], "rig", "lever");
    assert.ok(result.success);
    assert.deepEqual(result.value.links.map((link) => link.id), ["post", "arm"]);
    assert.deepEqual(result.value.joints?.map((joint) => joint.id), ["pivot"]);
  });

  test("a model without a joint is one link", (): void => {
    const result = readRig([box()], "model", "box");
    assert.ok(result.success);
    assert.equal(result.value.links.length, 1);
    assert.equal(result.value.joints?.length ?? 0, 0);
  });

  test("a name that is not declared is refused", (): void => {
    const result = readRig([lever], "rig", "winch");
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "reference");
  });
});
