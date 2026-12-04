import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeTableTennisTable as Table } from "../index";

test("the table tennis surface, net and end lines meet the regulation dimensions", (): void => {
  const table = Table.create();
  assert.ok(Math.abs(table.affordance("surface").frame.translation.y - 0.76) <= 1e-9);
  assert.ok(Math.abs(table.affordance("net").frame.translation.y - 0.9125) <= 1e-9);
  const length: number = table.affordance("far").frame.translation.z - table.affordance("end").frame.translation.z;
  assert.ok(Math.abs(length - 2.74) <= 1e-9);
});
