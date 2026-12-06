import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeStartingGate } from "../../sport/AutoMovieArchetypeStartingGate";
import { createStartingGateArchetype } from "./createStartingGateArchetype";

const ROUNDING: number = 1e-12;
const PITCH: number = AutoMovieArchetypeStartingGate.PITCH;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= ROUNDING, `${label}: ${JSON.stringify(actual)}`);
}

test("divides a row of stalls by one more partition than stalls, centred on the origin", (): void => {
  const gate = createStartingGateArchetype({ stalls: 3 }, 8);
  const partitions = gate.parts.filter(({ id }) => /^partition\d+$/.test(id));
  assert.equal(partitions.length, 4);
  partitions.forEach((partition, k): void => {
    assert.ok(partition.transform !== null);
    assert.ok(Math.abs(partition.transform.translation.x - (k - 1.5) * PITCH) <= ROUNDING, partition.id);
  });
  const stalls = gate.affordances.filter(({ id }) => /^stall\d+$/.test(id));
  assert.deepEqual(stalls.map(({ frame }) => Math.round(frame.translation.x / PITCH)), [-1, 0, 1]);
  const mass: number | undefined = gate.dimensions.mass;
  assert.ok(mass !== undefined && Math.abs((gate.body?.mass ?? NaN) - 3 * mass) <= ROUNDING * 3 * mass);
});

test("hangs two front leaves per stall on hinges that open both out toward +Z with the first", (): void => {
  const gate = createStartingGateArchetype({ stalls: 2 }, 8);
  const doors = gate.affordances.filter(({ id }) => /^door\d+$/.test(id));
  assert.deepEqual(doors.map(({ id }) => id), ["door0", "door1", "door2", "door3"]);
  for (const door of doors) {
    assert.equal(door.kind, "hinge");
    assert.equal(door.travel, AutoMovieArchetypeStartingGate.SWING);
    assert.deepEqual(door.follows, door.id === "door0" ? undefined : { type: "ratio", id: "door0", ratio: 1 });
    // Turning a point on the leaf, toward the stall's middle (local +X), about the hinge axis (local +Y) by a
    // positive quarter turn carries it out toward +Z.
    const axis = AutoMovieEngineQuaternion.rotateVector(door.frame.rotation, { x: 0, y: 1, z: 0 });
    const reach = AutoMovieEngineQuaternion.rotateVector(door.frame.rotation, { x: 1, y: 0, z: 0 });
    const swung = AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.prepareAxisAngle(axis)(90), reach);
    assert.ok(swung.z > 1 - 1e-9, `${door.id} ${JSON.stringify(swung)}`);
  }
});

test("hinges each rear door at its +X partition so it swings back toward -Z", (): void => {
  const gate = createStartingGateArchetype({ stalls: 1 }, 8);
  const rear = gate.affordances.find(({ id }) => id === "rear0");
  const depth: number | undefined = gate.dimensions.depth;
  const partition: number | undefined = gate.dimensions.partition;
  assert.ok(rear !== undefined && depth !== undefined && partition !== undefined);
  assert.ok(Math.abs(rear.frame.translation.x - (PITCH - partition) / 2) <= ROUNDING);
  assert.ok(Math.abs(rear.frame.translation.z + depth) <= ROUNDING);
  const axis = AutoMovieEngineQuaternion.rotateVector(rear.frame.rotation, { x: 0, y: 1, z: 0 });
  const reach = AutoMovieEngineQuaternion.rotateVector(rear.frame.rotation, { x: 1, y: 0, z: 0 });
  near(reach, { x: -1, y: 0, z: 0 }, "reaches toward -X");
  assert.ok(AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.prepareAxisAngle(axis)(90), reach).z < -1 + 1e-9);
});

test("refuses a stall count that is not a whole number from one to the most a gate carries", (): void => {
  for (const stalls of [0, 2.5, AutoMovieArchetypeStartingGate.MOST_STALLS + 1])
    assert.throws(() => createStartingGateArchetype({ stalls }), { name: "AutoMovieArchetypeRefusal", archetype: "startingGate", axis: "stalls", value: stalls });
});
