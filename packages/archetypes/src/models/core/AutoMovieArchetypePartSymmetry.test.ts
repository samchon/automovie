import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeQuadrupedEars } from "../animals/domestic/AutoMovieArchetypeQuadrupedEars";
import { AutoMovieArchetypeHorse } from "../animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMyriapod } from "../animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeGurney } from "../furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHingedCabinet } from "../furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeHospitalBed } from "../furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeSeat } from "../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeCableMachine } from "../gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeExerciseBike } from "../gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeSleeve } from "../gym/AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeWoodenDummy } from "../gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeAircraft } from "../vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeBicycle } from "../vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCarriage } from "../vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeMotorcycle } from "../vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeTransitBus } from "../vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWagon } from "../vehicles/land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeDoubleScull } from "../vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeRowboat } from "../vehicles/water/AutoMovieArchetypeRowboat";
import { AutoMovieArchetypeScenicShip } from "../vehicles/water/AutoMovieArchetypeScenicShip";

type Mirror = NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["symmetries"]>[number];

function mechanism(part: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
  const drawn = part.uses.drawn?.part;
  return drawn?.type === "assembly" ? mechanism(drawn) : part;
}

function symmetry(part: IAutoMoviePartAssembly): Mirror {
  const mirror = mechanism(part).rig?.symmetries?.[0];
  assert.ok(mirror);
  return mirror;
}

function image(part: IAutoMoviePartAssembly, name: string, value: number): number {
  const law = symmetry(part).values.find(({ coordinate }) => coordinate.of === name);
  if (law === undefined) return value;
  assert.ok(typeof law.factor === "number" && typeof law.offset === "number");
  return value * law.factor + law.offset;
}

for (const [name, make] of [["bicycle", AutoMovieArchetypeBicycle.part], ["exercise bike", AutoMovieArchetypeExerciseBike.part]] as const)
  test(`mirrors moving pedals of the ${name} without tipping them`, () => {
    const part = make();
    readPart(part, (bike) => {
      for (const crank of [0, 35, 220]) {
        const [x, y, z] = bike.port("leftPedal", { crank }).at;
        const other = image(part, "crank", crank);
        const right = bike.port("rightPedal", { crank: other });
        assertTriple(right.at, [-x, y, z], name);
        assertTriple(right.out, [0, 1, 0], name);
        assert.equal(image(part, "leftSpindle", -crank), -other);
        assert.equal(image(part, "rightSpindle", -crank), -other);
      }
    });
  });

test("mirrors raised ear tips across opposed hinges", () => {
  const ears = AutoMovieArchetypeQuadrupedEars.part({ length: 0.14, spacing: 0.12 });
  readPart(ears, (head) => {
    const [x, y, z] = head.port("leftTip", { leftEar: 30 }).at;
    assertTriple([x, y, z], [0.06, 0.07 * Math.sqrt(3), 0.07], "bent ear");
    const rightEar = image(ears, "leftEar", 30);
    assertTriple(head.port("rightTip", { rightEar }).at, [-x, y, z], "other ear");
    assert.equal(image(ears, "rightEar", rightEar), 30);
  });
});

test("mirrors a myriapod turn along every articulated segment", () => {
  const part = AutoMovieArchetypeMyriapod.part({ segments: 4 });
  readPart(part, (body) => {
    const [x, y, z] = body.port("tail", { segment2: 10, segment3: 10, segment4: 10 }).at;
    assert.ok(Math.abs(x) > 0.001);
    const other = Object.fromEntries([2, 3, 4].map((n) => {
      const name = `segment${n}`;
      return [name, image(part, name, 10)];
    }));
    assertTriple(body.port("tail", other).at, [-x, y, z], "tail");
    const [a, b, c] = body.port("leftFeelerTip", { leftFeelerJoint1: 30 }).at;
    assert.ok(a > body.port("leftFeelerTip").at[0] + 0.03);
    const rightFeelerJoint1 = image(part, "leftFeelerJoint1", 30);
    assertTriple(body.port("rightFeelerTip", { rightFeelerJoint1 }).at, [-a, b, c], "feeler");
  });
});

for (const [name, make] of [["gurney", AutoMovieArchetypeGurney.part], ["hospital bed", AutoMovieArchetypeHospitalBed.part]] as const)
  test(`mirrors caster swivels but preserves rolling direction on the ${name}`, () => {
    const part = make();
    const mirror = symmetry(part);
    for (const [from, to] of [[1, 2], [2, 1], [3, 4], [4, 3]] as const)
      for (const kind of ["Swivel", "Roll"]) {
        const id = `caster${from}${kind}`;
        assert.equal(mirror.parts.find((pair) => pair.from === id)?.to, `caster${to}${kind}`);
        assert.equal(image(part, id, 10), kind === "Swivel" ? -10 : 10);
      }
    readPart(part, (bed) => assert.ok(bed.weigh().mass > 0));
  });

for (const [name, make, reversed] of [
  ["bicycle", AutoMovieArchetypeBicycle.part, ["steering"]],
  ["motorcycle", AutoMovieArchetypeMotorcycle.part, ["steering"]],
  ["car", AutoMovieArchetypeCar.part, ["wheel", "frontLeftWheel", "frontRightWheel"]],
  ["bus", AutoMovieArchetypeTransitBus.part, ["wheel", "frontLeftWheel", "frontRightWheel"]],
  ["wagon", AutoMovieArchetypeWagon.part, ["frontAxle"]],
  ["carriage", AutoMovieArchetypeCarriage.part, ["frontAxle"]],
  ["ship", AutoMovieArchetypeScenicShip.part, ["helmWheel", "rudder"]],
  ["helicopter", AutoMovieArchetypeHelicopter.part, ["cyclicRoll", "mainRotor"]],
  ["aircraft", AutoMovieArchetypeAircraft.part, ["leftAileron", "rightAileron", "rudder", "noseSteer", "propeller"]],
] as const)
  test(`mirrors the steering coordinates of the ${name}`, () => {
    const part = make();
    for (const id of reversed) assert.equal(image(part, id, 10), -10, id);
    if (name === "aircraft") {
      assert.equal(image(part, "leftWheel", 10), 10);
      assert.equal(image(part, "rightWheel", 10), 10);
    }
    if (name === "bus" || name === "car")
      assert.ok(!symmetry(part).parts.some(({ from }) => from === "leftSteeringGrip"));
    readPart(part, (vehicle) => assert.ok(vehicle.weigh().mass > 0));
  });

test("mirrors the blade hinges of a four-bladed helicopter", () => {
  const part = AutoMovieArchetypeHelicopter.part({ build: { mainRotor: { blades: 4, pitch: 12.5 } } });
  const { parts } = symmetry(part);
  assert.equal(parts.find(({ from }) => from === "mainBlade1")?.to, "mainBlade3");
  assert.equal(parts.find(({ from }) => from === "mainBlade3")?.to, "mainBlade1");
  assert.equal(image(part, "tailBlade0", 5), -5);
  assert.equal(image(part, "tailBlade1", 5), -5);
  readPart(part, (aircraft) => assert.ok(aircraft.weigh().mass > 0));
});

test("mirrors level oars and keeps the separate inclinations of stepped locks", () => {
  for (const part of [AutoMovieArchetypeRowboat.part({ lockStep: 0.02 }), AutoMovieArchetypeDoubleScull.part()]) {
    assert.equal(mechanism(part).rig?.symmetries?.length ?? 0, 0);
    readPart(part, (boat) => assert.ok(boat.weigh().mass > 0));
  }
  const level = AutoMovieArchetypeRowboat.part({ lockStep: 0 });
  assert.equal(symmetry(level).parts.find(({ from }) => from === "leftFeather")?.to, "rightFeather");
  readPart(level, (boat) => {
    const [x, y, z] = boat.port("leftTip", { leftFeather: 45 }).at;
    assertTriple(boat.port("rightTip", { rightFeather: 45 }).at, [-x, y, z], "rowing blade");
  });
});

test("mirrors a common sleeve but makes no such promise about unlike loads", () => {
  const leftSleeve = AutoMovieArchetypeSleeve.create({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 4 });
  const bar = (rightSleeve: IAutoMoviePartAssembly) =>
    AutoMovieArchetypeSleeve.bar({ between: 1.31, shaftDiameter: 0.028, grip: 0.81, hand: 0.1, shaftKg: 12,
      leftSleeve, rightSleeve });
  assert.equal(image(bar(leftSleeve), "spinLeft", 30), -30);
  const other = AutoMovieArchetypeSleeve.create({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 6 });
  assert.equal(bar(other).rig?.symmetries?.length ?? 0, 0);
});

test("reverses upright swivels and preserves lateral hinges", () => {
  const chair = AutoMovieArchetypeSeat.part({ kind: "office" });
  const { mass, ...machine } = GYM_INPUTS.cableMachine.pulldown;
  const cable = AutoMovieArchetypeCableMachine.part({ ...machine, massKg: mass });
  const { mass: weight, ...wood } = GYM_INPUTS.woodenDummy;
  const dummy = AutoMovieArchetypeWoodenDummy.part({ ...wood, massKg: weight });
  assert.equal(image(chair, "swivel", 35), -35);
  assert.equal(image(cable, "swing", 25), -25);
  assert.equal(image(cable, "twist", -20), 20);
  assert.equal(image(cable, "aim", 10), 10);
  assert.equal(image(dummy, "armMiddleSway", -5), 5);
  assert.equal(image(dummy, "armMiddleLift", 5), 5);
});

test("distinguishes paired closures and stirrups from one-sided fittings", () => {
  const bare = AutoMovieArchetypeHorse.part();
  const saddle = AutoMovieArchetypeHorse.part({ tack: EQUID_INPUTS.equipment.sidesaddle });
  const locker = AutoMovieArchetypeHingedCabinet.part({ kind: "locker" });
  const bus = AutoMovieArchetypeTransitBus.part({ standingFittings: { straps: 3 } });
  assert.ok(symmetry(bare).parts.length > 0);
  assert.equal(symmetry(AutoMovieArchetypeHingedCabinet.part()).parts.find(({ from }) => from === "leftDoor")?.to,
    "rightDoor");
  for (const part of [saddle, locker, bus])
    assert.equal(mechanism(part).rig?.symmetries?.length ?? 0, 0);
  assert.ok(saddle.controls?.leftStirrupSwing);
  assert.ok(locker.controls?.door);
  assert.ok(bus.controls?.strapPendulum3);
  assert.ok(bus.controls?.stopButton);
});
