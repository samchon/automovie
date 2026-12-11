import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffordanceCoupling, IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeElevator } from "../../architecture/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeAssembly } from "../../core/AutoMovieArchetypeAssembly";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { admitAssemblyCoupling } from "./admitAssemblyCoupling";
import { prepareAssemblyRest } from "./prepareAssemblyRest";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const PLACED: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const MEMBERS = { car: { archetype: requireArchetypeFixture(AutoMovieArchetypeElevator.create(undefined, 7)), placement: PLACED } };
const [REST] = prepareAssemblyRest("assembly", "lift", "lift", MEMBERS);

test("couples an articulation to another, leaving every other affordance as it was", (): void => {
  const follows: IAutoMovieAffordanceCoupling & { id: AutoMovieArchetypeAssembly.Ids<typeof MEMBERS> } = {
    type: "ratio",
    id: "car/leftDoor",
    ratio: -1,
  };
  const coupled = admitAssemblyCoupling<typeof MEMBERS>("assembly", REST, "car/rightDoor", follows);
  assert.deepEqual(coupled.affordances.find(({ id }) => id === "car/rightDoor")?.follows, follows);
  assert.equal(coupled.affordances.length, REST.affordances.length);
  for (const [k, affordance] of coupled.affordances.entries()) if (affordance.id !== "car/rightDoor") assert.equal(affordance, REST.affordances[k]);
  assert.equal(REST.affordances.find(({ id }) => id === "car/rightDoor")?.follows, undefined);
});

test("refuses a follower that is no articulation, listing the assembly's articulations", (): void => {
  assert.throws(() => admitAssemblyCoupling<typeof MEMBERS>("assembly", REST, "car/floor", { type: "ratio", id: "car/leftDoor", ratio: 1 }), (error: unknown): boolean => {
    assert.ok(error instanceof AutoMovieArchetypeRefusal && error.feasible?.kind === "alternatives");
    assert.equal(error.axis, "articulation");
    assert.equal(error.value, "car/floor");
    const { values } = error.feasible;
    assert.ok(values.includes("car/leftDoor") && values.includes("car/rightDoor"), values.join());
    assert.ok(!values.includes("car/floor"));
    return true;
  });
});

test("refuses a second coupling of the same follower, naming the leader it has", (): void => {
  const once = admitAssemblyCoupling<typeof MEMBERS>("assembly", REST, "car/rightDoor", { type: "ratio", id: "car/leftDoor", ratio: -1 });
  assert.throws(() => admitAssemblyCoupling<typeof MEMBERS>("assembly", once, "car/rightDoor", { type: "ratio", id: "car/leftDoor", ratio: 1 }), {
    name: "AutoMovieArchetypeRefusal",
    axis: "car/rightDoor",
    feasible: { kind: "alternatives", values: ["car/leftDoor"] },
    reason: '"car/rightDoor" already follows "car/leftDoor"',
  });
});
