import { partModel } from "./partModel";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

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
import { accessCases } from "./accessCases";
import { findStatement } from "../../../internal/test/staging/findStatement";

test("the key visits three frames in five moves for one and two actors", () => {
  const key = accessCases().find(({ name }) => name === "access-key")!;
  const counts: number[] = [];
  withStageCompiler.fresh(() => {
    for (const person of ["f-average", "m-average"] as const) {
      const stage = key.stage(person);
      const opens = stage.statements.filter(({ id }) => id === "opens");
      assert.equal(opens.length, 1);
      const group = opens[0]!;
      assert.ok(group.type === "group");
      const targets = [0, 1, 2, 3, 4].map((i) => {
        findStatement(group, "arrival" + i, "instant");
        const { aim } = findStatement(group, "way/arrives" + i, "goal");
        assert.ok(aim.type === "frame");
        return aim.in;
      });
      assert.deepEqual(targets[0], targets[4]);
      assert.deepEqual(targets[1], targets[3]);
      assert.notDeepEqual(targets[1], targets[2]);
      counts.push(new Set(targets).size);
    }
  });
  assert.deepEqual(counts, [3, 3]);
});

test("a toddler walk and a seated fall are each built once for every stature", () => {
  const hands: Parameters<typeof limbs.reach>[] = [];
  const seats: Parameters<typeof floorWay.lain>[] = [];
  const names = ageCases(
    (...args) => {
      hands.push(args);
      return limbs.reach(...args);
    },
    (...args) => {
      seats.push(args);
      return floorWay.lain(...args);
    },
  ).map(({ name }) => name);
  assert.deepEqual(names.filter((name) => name.startsWith("age-toddler-walk-")), ["age-toddler-walk-f-small", "age-toddler-walk-m-tall"]);
  assert.deepEqual(names.filter((name) => name.startsWith("age-plop-down-")), ["age-plop-down-f-small", "age-plop-down-m-tall", "age-plop-down-m-short-legged"]);
  assert.deepEqual(hands, [[0.56, 0.61, 0.21]]);
  assert.deepEqual(seats, [["seat", { from: "seatContact", to: null, sets: "still" }]]);
});

test("both burpees share the two palm contacts of the same movement", () => {
  const hands: Parameters<typeof floorWay.palm>[] = [];
  const cases = floorStationCases((...args) => {
    hands.push(args);
    return floorWay.palm(...args);
  });
  assert.deepEqual(cases.map(({ name }) => name).filter((name) => name.startsWith("floor-burpee")), ["floor-burpee", "floor-burpee-f-small"]);
  assert.deepEqual(hands.map(([side, , span]) => [side, span.from, span.to]), [["left", "palms1", "tuck1"], ["right", "palms1", "tuck1"]]);
});

test("the two machines with a backrest each prepare one upper back contact", () => {
  const backs: Parameters<typeof floorWay.lain>[] = [];
  machineSetCases((...args) => {
    backs.push(args);
    return floorWay.lain(...args);
  });
  const support = ["upperBack", { from: "leans", to: null, sets: "still" }];
  assert.deepEqual(backs, [support, support]);
});

test.each(["one", "both", "sitBack"] as const)("a continuation prepares only its own kneel, %s", (way) => {
  const reference = kneelCases().find((one) => one.name === "kneel-" + way);
  assert.ok(reference);
  const starts: string[] = [];
  const built: ReturnType<typeof AutoMovieMotionKneel.kneel>[] = [];
  const continued = knelt("continues", way, { seconds: 1, does: () => [] }, (chosen) => {
    const start = kneelCases.start(chosen, (props) => {
      const act = AutoMovieMotionKneel.kneel(props);
      built.push(act);
      return act;
    });
    starts.push(start.name);
    return start;
  });
  assert.deepEqual(starts, [reference.name]);
  withStageCompiler.fresh(() => {
    const before = reference.stage("f-average");
    const after = continued.stage("f-average");
    assert.equal(after.seconds, before.seconds! + 1);
    assert.deepEqual(after.statements, before.statements);
    assert.deepEqual(after.bodies, before.bodies);
    const sets = after.statements.filter(({ id }) => id === "set");
    assert.equal(sets.length, 1);
    const set = sets[0]!;
    assert.equal(built.length, 1);
    assert.equal(set, built[0]);
    assert.ok(set.type === "group");
    findStatement(set, "down", "instant");
    assert.equal(set.statements.filter(({ id }) => id === "lowest").length, 0);
  });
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
  ["water-fish-cruise", waterCases, ["fish"]],
  ["water-snake-swims", waterCases, ["snake"]],
  ["rope-swing-and-land", apparatusCases, ["rope"]],
  ["rope-swing-and-land", apparatusCases, ["platform"]],
  ["rowing-double-scull", apparatusCases, ["boat"]],
  ["beside-bicycle-wheeled", besideVehicleCases, ["bicycle"]],
  ["riding-horse-trot", ridingCases, ["horse"]],
  ["vehicle-towed", vehicleCases, ["tug", "towed"]],
] as const)("%s reads each placed model once for its body and its way", (name, cases, ids): void => {
  const compiler = new PlacementCompiler();
  const builds: Parameters<typeof partModel>[] = [];
  const started: string[] = [];
  const make: typeof partModel.from = (id, create, ...args) => {
    started.push(id);
    const part = create(...args);
    builds.push([id, part]);
    return partModel(id, part);
  };
  try {
    const row = cases(make).find((candidate) => candidate.name === name);
    assert.ok(row);
    assert.deepEqual(started, []);
    assert.equal(builds.length, 0);
    const stage = withStageCompiler(compiler, () => row.stage("f-average"));
    assert.deepEqual(started, builds.map(([id]) => id));
    assert.deepEqual(started, name === "rope-swing-and-land" ? ["rope", "platform"] : ids);
    if (name === "rowing-double-scull") {
      assert.deepEqual(compiler.rigs.map(({ id }) => id), ["bow", "stroke"]);
      for (const rig of compiler.rigs) assert.equal(rig, stage.declarations?.find(({ id }) => id === rig.id));
    }
    const requested = builds.filter(([id]) => ids.some((wanted) => wanted === id));
    assert.deepEqual(requested.map(([id]) => id), ids);
    const parts = new Set<unknown>();
    for (const id of ids) {
      const model = stage.declarations?.find((one) => one.id === id);
      assert.ok(model?.type === "part-model");
      assert.equal(requested.find(([key]) => key === id)?.[1], model.root.part);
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
    compiler.close();
  }
});
