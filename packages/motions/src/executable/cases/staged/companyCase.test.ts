import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeClimbingRope,
  AutoMovieArchetypeDoubleScull,
  AutoMovieArchetypeFish,
  AutoMovieArchetypeSnake,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypePlyoBox,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { AutoMovieMotionKneel } from "../../../templates/locomotion/floor/AutoMovieMotionKneel";
import { knelt } from "./knelt";
import { kneelCases } from "./kneelCases";
import { apparatusCases } from "./apparatusCases";
import { besideVehicleCases } from "./besideVehicleCases";
import { ridingCases } from "./ridingCases";
import { vehicleCases } from "./vehicleCases";
import { waterCases } from "./waterCases";
import { machineSetCases } from "./machineSetCases";
import { everydayCases } from "./everydayCases";
import { bedCases } from "./bedCases";
import { floorStationCases } from "./floorStationCases";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { seatOf } from "./seatOf";
import { placeSitter } from "./placeSitter";
import { liesOnBack } from "./liesOnBack";
import { ageCases } from "./ageCases";
import { floorWay } from "./floorWay";
import { limbs } from "./limbs";

test("a toddler walk and a seated fall are each built once for every stature", () => {
  const reach = vi.spyOn(limbs, "reach");
  const contact = vi.spyOn(floorWay, "lain");
  try {
    const names = ageCases().map(({ name }) => name);
    assert.deepEqual(names.filter((name) => name.startsWith("age-toddler-walk-")), ["age-toddler-walk-f-small", "age-toddler-walk-m-tall"]);
    assert.deepEqual(names.filter((name) => name.startsWith("age-plop-down-")), ["age-plop-down-f-small", "age-plop-down-m-tall", "age-plop-down-m-short-legged"]);
    assert.deepEqual([
      reach.mock.calls.filter(([out, up, ahead]) => out === 0.56 && up === 0.61 && ahead === 0.21).length,
      contact.mock.calls.filter(([part, span]) => part === "seat" && span.from === "seatContact").length,
    ], [1, 1]);
  } finally {
    contact.mockRestore();
    reach.mockRestore();
  }
});

test("both burpees share the two palm contacts of the same movement", () => {
  const palm = vi.spyOn(floorWay, "palm");
  try {
    assert.deepEqual(floorStationCases().map(({ name }) => name).filter((name) => name.startsWith("floor-burpee")), ["floor-burpee", "floor-burpee-f-small"]);
    assert.deepEqual(palm.mock.calls.filter(([, , span]) => span.from === "palms1").map(([side]) => side).sort((a, b) => a < b ? -1 : a > b ? 1 : 0), ["left", "right"]);
  } finally {
    palm.mockRestore();
  }
});

test("the two machines with a backrest each prepare one upper back contact", () => {
  const contact = vi.spyOn(floorWay, "lain");
  try {
    machineSetCases();
    assert.equal(contact.mock.calls.filter(([part, span]) => part === "upperBack" && span.from === "leans").length, 2);
  } finally {
    contact.mockRestore();
  }
});

test.each(["one", "both", "sitBack"] as const)("a continuation prepares only its own kneel, %s", (way) => {
  const reference = kneelCases().find((one) => one.name === "kneel-" + way);
  assert.ok(reference);
  const kneels = vi.spyOn(AutoMovieMotionKneel, "kneel");
  const crouches = vi.spyOn(AutoMovieMotionKneel, "crouch");
  try {
    const continued = knelt("continues", way, { seconds: 1, does: () => [] });
    assert.deepEqual([kneels.mock.calls.length, crouches.mock.calls.length], [1, 0]);
    assert.equal(kneels.mock.calls[0]![0].on, way === "sitBack" ? "heels" : way);
    withStageCompiler.fresh(() => {
      const before = reference.stage("f-average");
      const after = continued.stage("f-average");
      assert.equal(after.seconds, before.seconds! + 1);
      assert.deepEqual(after.statements, before.statements);
      assert.deepEqual(after.bodies, before.bodies);
    });
  } finally {
    crouches.mockRestore();
    kneels.mockRestore();
  }
});

test.each([
  ["everyday-seated-hold", everydayCases],
  ["everyday-type-seated", everydayCases],
  ["machine-set-leg-curl-seated", machineSetCases],
  ["bed-wake-and-rise", bedCases],
  ["floor-burpee-f-small", floorStationCases],
] as const)("%s reads the chosen rig once and places it in its starting pose", (name, cases) => {
  const compiler = new PlacementCompiler();
  try {
    const row = cases().find((candidate) => candidate.name === name);
    assert.ok(row);
    const stage = withStageCompiler(compiler, () => row.stage("f-average"));
    const person = stage.bodies.filter(({ id }) => id === "a");
    const rig = compiler.rigs.filter(({ id }) => id === "a");
    assert.equal(person.length, 1);
    assert.equal(rig.length, 1);
    assert.equal(rig[0], stage.declarations?.find(({ id }) => id === "a"));
    const base = { id: "a", person: "f-average", compiler } as const;
    if (name === "machine-set-leg-curl-seated") {
      const start = person[0]!.start!;
      assert.deepEqual(start.place, placeSitter({ ...base, on: { x: 0, y: 0.5, z: 0 } }).body.start!.place);
      for (const side of ["left", "right"]) {
        for (const [joint, value] of [["UpperLeg", 84], ["LowerLeg", 5], ["Foot", 0]] as const)
          assert.equal(start.values?.find(({ of, axis }) => of === side + joint && axis === "flexion")?.value, value);
      }
    } else if (name === "bed-wake-and-rise") {
      const lying = withStageCompiler(compiler, () => liesOnBack.placed({ id: "a", person: "f-average", at: { x: 0.8, y: 0.39, z: 0.1 } }));
      assert.deepEqual(person[0], lying.body);
    } else if (name === "floor-burpee-f-small") {
      const smaller = placePerson({ ...base, person: "f-small", at: { x: 0, y: 0, z: 0 } });
      assert.deepEqual(person[0], smaller.body);
      assert.deepEqual(rig[0], smaller.declaration);
    } else {
      assert.deepEqual(person[0], placeSitter({ ...base, on: { x: 0, y: seatOf.HEIGHT, z: 0 } }).body);
      assert.ok(stage.bodies.some(({ id }) => id === seatOf.ID));
      assert.ok(stage.statements.some(({ id }) => id === "a sits"));
    }
  } finally {
    compiler.close();
  }
});

/** Count actual entity and rig requests, including requests served by the compiler cache. */
class PlacementCompiler extends AutoMovieCompiler {
  public readonly rigs: { readonly id: unknown }[] = [];
  public readonly placed: { readonly id: unknown }[] = [];

  public override get model() {
    const model = super.model;
    const product = new Proxy(model.product, {
      apply: (read, receiver, args: unknown[]) => {
        const [declaration, request] = args;
        if (request && typeof request === "object" && "type" in request && request.type === "rig" &&
          declaration && typeof declaration === "object" && "id" in declaration)
          this.rigs.push(declaration);
        if (request && typeof request === "object" && "type" in request && request.type === "entity" &&
          declaration && typeof declaration === "object" && "id" in declaration)
          this.placed.push(declaration);
        return Reflect.apply(read, receiver, args);
      },
    });
    return new Proxy(model, {
      get: (target, key, receiver) => key === "product" ? product : Reflect.get(target, key, receiver),
    });
  }
}

test.each([
  ["water-fish-cruise", waterCases, ["fish"], AutoMovieArchetypeFish],
  ["water-snake-swims", waterCases, ["snake"], AutoMovieArchetypeSnake],
  ["rope-swing-and-land", apparatusCases, ["rope"], AutoMovieArchetypeClimbingRope],
  ["rope-swing-and-land", apparatusCases, ["platform"], AutoMovieArchetypePlyoBox],
  ["rowing-double-scull", apparatusCases, ["boat"], AutoMovieArchetypeDoubleScull],
  ["beside-bicycle-wheeled", besideVehicleCases, ["bicycle"], AutoMovieArchetypeBicycle],
  ["riding-horse-trot", ridingCases, ["horse"], AutoMovieArchetypeHorse],
  ["vehicle-towed", vehicleCases, ["tug", "towed"], AutoMovieArchetypeCar],
] as const)("%s reads each placed model once for its body and its way", (name, cases, ids, maker): void => {
  const compiler = new PlacementCompiler();
  const builds = vi.spyOn(maker, "part");
  try {
    const row = cases().find((candidate) => candidate.name === name);
    assert.ok(row);
    const stage = withStageCompiler(compiler, () => row.stage("f-average"));
    assert.equal(builds.mock.calls.length, ids.length, name);
    const parts = new Set<unknown>();
    for (const id of ids) {
      const model = stage.declarations?.find((one) => one.id === id);
      assert.ok(model?.type === "part-model");
      assert.ok(builds.mock.results.some((item) => item.type === "return" && item.value === model.root.part));
      parts.add(model.root.part);
      const placed = compiler.placed.filter((one) => one.id === id);
      assert.equal(placed.length, 1, id);
      assert.equal(placed[0], model);
      const matching = stage.bodies.filter((body) => body.id === id);
      assert.equal(matching.length, 1);
      assert.deepEqual(matching[0]!.rig, { type: "reference", target: "part-model", id });
      if (id === "fish" || id === "snake") {
        const height = id === "fish" ? 2 * 0.3175 : 0.3 * 0.99;
        const expected = placeModel({ declaration: model, at: { x: 0, y: height, z: 0 }, compiler });
        assert.deepEqual(matching[0], expected.body);
      }
    }
    assert.equal(parts.size, ids.length);
    assert.ok(stage.statements.length > 0);
  } finally {
    builds.mockRestore();
    compiler.close();
  }
});
