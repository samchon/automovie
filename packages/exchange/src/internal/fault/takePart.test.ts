import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "./ImportFault";
import { takePart } from "./takePart";

test("goes on after a fault of the file and passes any other error on", (): void => {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  assert.equal(takePart(findings, (): number => 3, 0, "It was left out."), 3);
  assert.deepEqual(findings, []);
  const read = (): number => {
    throw new ImportFault("nodes[2]", "It must be an object.");
  };
  assert.equal(takePart(findings, read, 0, "It was left out."), 0);
  assert.deepEqual(findings, [{ path: "nodes[2]", reason: "It must be an object. It was left out." }]);
  assert.throws(
    (): unknown => takePart(findings, (): number => { throw new TypeError("broken program"); }, 0, "It was left out."),
    TypeError,
  );
  assert.equal(findings.length, 1);
});
