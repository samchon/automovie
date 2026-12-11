import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeElevator } from "../../architecture/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeAssembly } from "../../core/AutoMovieArchetypeAssembly";
import { readPosedAssemblyMember } from "./readPosedAssemblyMember";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const CAR = requireArchetypeFixture(AutoMovieArchetypeElevator.create(undefined, 7));
const PLACED: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const MEMBERS: Readonly<Record<string, AutoMovieArchetypeAssembly.IMember>> = { car: { archetype: CAR, placement: PLACED } };

test("poses a member by the travel the assembly reads under its prefixed ids", (): void => {
  const read: string[] = [];
  const posed = readPosedAssemblyMember("lift", MEMBERS, "car", (id: string): number => {
    read.push(id);
    return id === "car/leftDoor" ? 0.2 : 0;
  });
  assert.ok(read.includes("car/leftDoor") && read.includes("car/rightDoor"), read.join());
  assert.ok(read.every((id) => id.startsWith("car/")));
  assert.deepEqual(posed.affordance("leftDoor").frame, CAR.articulate({ leftDoor: 0.2 }).affordance("leftDoor").frame);
  assert.deepEqual(posed.affordance("rightDoor").frame, CAR.affordance("rightDoor").frame);
});

test("refuses a member the assembly does not have, listing its members", (): void => {
  assert.throws(() => readPosedAssemblyMember("lift", MEMBERS, "van", () => 0), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "lift",
    axis: "member",
    value: "van",
    feasible: { kind: "alternatives", values: ["car"] },
  });
});
