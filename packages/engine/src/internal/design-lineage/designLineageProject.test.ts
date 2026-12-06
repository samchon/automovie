import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renovationLineage } from "../../../../../tooling/test-runner/src/support/engine/renovationLineage";

import { designLineageProject } from "./designLineageProject";

const RECORDS: { id: string }[] = [
  { id: "wall-north" },
  { id: "wall-south" },
  { id: "shoring-frame" },
  { id: "door-leaf" },
  { id: "floor-oak" },
  { id: "garden-bench" },
];

void test("keeps the records present at a phase and any record the lineage does not track", (): void => {
  // After structure: the south wall was stripped, the shoring struck, the door
  // set, and the oak floor still pending.
  assert.deepEqual(
    designLineageProject(renovationLineage(), "structure", RECORDS).map((record): string => record.id),
    ["wall-north", "door-leaf", "garden-bench"],
  );
  // After shoring alone: the south wall stands with the frame beside it.
  assert.deepEqual(
    designLineageProject(renovationLineage(), "shore", RECORDS).map((record): string => record.id),
    ["wall-north", "wall-south", "shoring-frame", "garden-bench"],
  );
});

void test("returns the very record objects in their input order", (): void => {
  const projected = designLineageProject(renovationLineage(), "finishes", RECORDS);
  assert.equal(projected[0], RECORDS[0]);
  assert.deepEqual(
    projected.map((record): string => record.id),
    ["wall-north", "door-leaf", "floor-oak", "garden-bench"],
  );
});
