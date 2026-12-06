import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cradleSiegeStructure } from "./cradleSiegeStructure";

const EPSILON: number = 1e-12;

test("closes a pouch cup over the arm's long end, scaled by the arm's section", (): void => {
  // An arm 0.15 m in radius whose axle stands 4 m up and whose long end is 6 m out.
  const radius: number = 0.15;
  const boxes = cradleSiegeStructure(4, 6, radius);
  assert.deepEqual(
    boxes.map((box) => box.id),
    ["pouch", "pouch-left", "pouch-right", "pouch-back"],
  );
  const [floor, left, right, back] = boxes;
  assert.ok(floor !== undefined && left !== undefined && right !== undefined && back !== undefined);
  const section: number = 2 * radius;
  const stock: number = section / 6;
  // The floor spans the section, its top on the arm's crown.
  assert.ok(Math.abs(floor.size.x - section) <= EPSILON && Math.abs(floor.size.z - section) <= EPSILON);
  assert.ok(Math.abs(floor.at.y + floor.size.y / 2 - (4 + radius)) <= EPSILON);
  assert.equal(floor.at.z, 6);
  // The walls stand on the crown, flush with the floor's outer edges, one radius tall.
  for (const [wall, sign] of [
    [left, 1],
    [right, -1],
  ] satisfies [NonNullable<typeof left>, number][]) {
    assert.ok(Math.abs(wall.at.x + (sign * wall.size.x) / 2 - (sign * section) / 2) <= EPSILON);
    assert.ok(Math.abs(wall.at.y - wall.size.y / 2 - (4 + radius)) <= EPSILON);
    assert.ok(Math.abs(wall.size.y - radius) <= EPSILON && Math.abs(wall.size.x - stock) <= EPSILON);
  }
  // The back fits between the walls' inner faces and is flush with the floor's back edge.
  assert.ok(Math.abs(back.size.x - (left.at.x - right.at.x - stock)) <= EPSILON);
  assert.ok(Math.abs(back.at.z - back.size.z / 2 - (6 - section / 2)) <= EPSILON);
});
