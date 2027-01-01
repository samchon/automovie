import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertNear } from "../../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCat } from "../../../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDonkey } from "../../../../templates/animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeBathtub } from "../../../../templates/architecture/AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "../../../../templates/architecture/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBellFrame } from "../../../../templates/architecture/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeClimbingHold } from "../../../../templates/architecture/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrowdBarrier } from "../../../../templates/architecture/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge } from "../../../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeFireHydrant } from "../../../../templates/architecture/AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeHatch } from "../../../../templates/architecture/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeJerseyBarrier } from "../../../../templates/architecture/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeKitchenSink } from "../../../../templates/architecture/AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeLampPost } from "../../../../templates/architecture/AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeLoadingTower } from "../../../../templates/architecture/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeMicrowave } from "../../../../templates/architecture/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeMovingWalkway } from "../../../../templates/architecture/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeOverheadBin } from "../../../../templates/architecture/AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeRefrigerator } from "../../../../templates/architecture/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeRobotArm } from "../../../../templates/architecture/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeRopeStanchions } from "../../../../templates/architecture/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "../../../../templates/architecture/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeShower } from "../../../../templates/architecture/AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap } from "../../../../templates/architecture/AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "../../../../templates/architecture/AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "../../../../templates/architecture/AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeWashingMachine } from "../../../../templates/architecture/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeBunkBed } from "../../../../templates/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeGurney } from "../../../../templates/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "../../../../templates/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeBowlingLane } from "../../../../templates/sport/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../../../templates/sport/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../../../templates/sport/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../../../templates/sport/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "../../../../templates/sport/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeDart } from "../../../../templates/sport/equipment/AutoMovieArchetypeDart";
import { AutoMovieArchetypeRelayBaton } from "../../../../templates/sport/equipment/AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypePuttingGreen } from "../../../../templates/sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeStartingGate } from "../../../../templates/sport/field/AutoMovieArchetypeStartingGate";
import { AutoMovieArchetypeStageBayonet } from "../../../../templates/weapons/AutoMovieArchetypeStageBayonet";
import { AutoMovieArchetypeStageCasing } from "../../../../templates/weapons/AutoMovieArchetypeStageCasing";
import { AutoMovieArchetypeStageMatchlock } from "../../../../templates/weapons/AutoMovieArchetypeStageMatchlock";

function read(part: IAutoMoviePart): IPartProducts {
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    assert.ok(result.bounds);
    return result;
  } finally {
    compiler.close();
  }
}

function low(result: IPartProducts, expected: readonly [number, number, number]) {
  const { x, y, z } = result.bounds!.min;
  assertTriple([x, y, z], expected, "least corner");
}

function high(result: IPartProducts, expected: readonly [number, number, number]) {
  const { x, y, z } = result.bounds!.max;
  assertTriple([x, y, z], expected, "greatest corner");
}

/** Exercise the public defaults against the corresponding template suites' stated dimensions and names. */
export const DEFAULT_PRODUCTS = [
  ["AC34:Cat", "Cat", "part", "default", () => {
    const result = read(AutoMovieArchetypeCat.part());
    assertNear(result.weight!.mass, 4.5, "Cat mass");
  }],
  ["AC34:Donkey", "Donkey", "part", "default", () => {
    const result = read(AutoMovieArchetypeDonkey.part());
    assertNear(result.weight!.mass, 151.4, "Donkey mass");
  }],
  ["AC33:Bathtub", "Bathtub", "part", "default", () => {
    const result = read(AutoMovieArchetypeBathtub.part());
    for (const name of ["bottom", "edge", "top", "seat", "backrest"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "top", "edge"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC33:BeerTap", "BeerTap", "part", "default", () => {
    const result = read(AutoMovieArchetypeBeerTap.part());
    for (const name of ["leftMouth", "rightMouth", "leftTap", "rightTap"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "leftMouth", "rightMouth", "leftTap", "rightTap"]) assert.ok(result.ports?.[name], name);
    for (const name of ["leftPull", "rightPull"]) {
      assert.ok(Object.hasOwn(result.controls!, name), name);
      assert.equal(result.controls![name], 0);
    }
    assert.equal(result.dimensions?.plate, 0.01);
  }],
  ["AC32:BellFrame", "BellFrame", "part", "default", () => {
    const result = read(AutoMovieArchetypeBellFrame.part());
    for (const name of ["step", "lip"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "step", "lip"]) assert.ok(result.ports?.[name], name);
    for (const name of ["bell", "clapper"]) assert.ok(Object.hasOwn(result.controls!, name), name);
  }],
  ["AC32:ClimbingHold", "ClimbingHold", "part", "default", () => {
    const result = read(AutoMovieArchetypeClimbingHold.part());
    for (const name of ["grip", "toe"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "grip", "toe"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC32:CrowdBarrier", "CrowdBarrier", "part", "default", () => {
    const result = read(AutoMovieArchetypeCrowdBarrier.part());
    for (const name of ["rail"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "rail", "top"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC32:Drawbridge", "Drawbridge", "part", "default", () => {
    const result = read(AutoMovieArchetypeDrawbridge.part());
    for (const name of ["leaf", "top", "heel", "toe", "leftCorner", "rightCorner"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "leaf", "top", "heel", "toe", "leftCorner", "rightCorner"]) assert.ok(result.ports?.[name], name);
    for (const name of ["leaf"]) assert.ok(Object.hasOwn(result.controls!, name), name);
  }],
  ["AC32:FireHydrant", "FireHydrant", "part", "default", () => {
    const result = read(AutoMovieArchetypeFireHydrant.part());
    for (const name of ["leftHoseMouth", "rightHoseMouth", "pumper", "nut"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "leftHoseMouth", "rightHoseMouth", "pumper", "nut"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC32:Hatch", "Hatch", "part", "default", () => {
    const result = read(AutoMovieArchetypeHatch.part());
    for (const name of ["mouth", "push"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
  }],
  ["AC32:JerseyBarrier", "JerseyBarrier", "part", "default", () => {
    const result = read(AutoMovieArchetypeJerseyBarrier.part());
    for (const name of ["edge", "top"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "top", "edge"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC33:KitchenSink", "KitchenSink", "part", "default", () => {
    const result = read(AutoMovieArchetypeKitchenSink.part());
    for (const name of ["edge", "bowl", "mouth", "handle"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "edge", "bowl", "mouth", "handle"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC32:LampPost", "LampPost", "part", "default", () => {
    const result = read(AutoMovieArchetypeLampPost.part());
    for (const name of ["post", "light"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "post", "light"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC32:LoadingTower", "LoadingTower", "part", "default", () => {
    const result = read(AutoMovieArchetypeLoadingTower.part());
    for (const name of ["boarding", "platform", "gangway", "door"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "boarding", "platform", "gangway", "door"]) assert.ok(result.ports?.[name], name);
  }],
  ["AC33:Microwave", "Microwave", "part", "default", () => {
    const result = read(AutoMovieArchetypeMicrowave.part());
    for (const name of ["doorGrip", "inside", "top"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "doorGrip", "inside", "top"]) assert.ok(result.ports?.[name], name);
    const keys = [1, 2, 3, 4].flatMap((row) => [1, 2, 3].map((col) => `key-${row}-${col}`));
    assert.deepEqual(Object.keys(result.controls!).sort(), ["door", ...keys]);
  }],
  ["AC32:MovingWalkway", "MovingWalkway", "part", "default", () => {
    const result = read(AutoMovieArchetypeMovingWalkway.part());
    for (const name of ["entryLanding", "exitLanding", "band", "leftHandrail", "rightHandrail"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "entryLanding", "exitLanding", "band", "leftHandrail", "rightHandrail"]) assert.ok(result.ports?.[name], name);
    for (const name of ["run"]) assert.ok(Object.hasOwn(result.controls!, name), name);
  }],
  ["AC33:OverheadBin", "OverheadBin", "part", "default", () => {
    const result = read(AutoMovieArchetypeOverheadBin.part());
    for (const name of ["latchFace", "mouth", "inside"]) assert.ok(result.sites!.some(({ id }) => id === name), name);
    for (const name of ["base", "latchFace", "mouth", "inside"]) assert.ok(result.ports?.[name], name);
    for (const name of ["doorHinge", "latch"]) assert.ok(Object.hasOwn(result.controls!, name), name);
  }],
  ["AC33:Refrigerator", "Refrigerator", "part", "default", () => {
    const result = read(AutoMovieArchetypeRefrigerator.part());
    assertNear(result.weight!.mass, 62, "Refrigerator mass");
    low(result, [-0.3, 0, 0]);
    high(result, [0.3, 1.86, 0.66]);
  }],
  ["AC33:RobotArm", "RobotArm", "part", "default", () => {
    const result = read(AutoMovieArchetypeRobotArm.part());
    assertNear(result.weight!.mass, 65, "RobotArm mass");
  }],
  ["AC32:RopeStanchions", "RopeStanchions", "part", "default", () => {
    const result = read(AutoMovieArchetypeRopeStanchions.part());
    assertNear(result.weight!.mass, 20, "RopeStanchions mass");
  }],
  ["AC32:Sandbag", "Sandbag", "part", "default", () => {
    const result = read(AutoMovieArchetypeSandbag.part());
    assertNear(result.weight!.mass, 18, "Sandbag mass");
  }],
  ["AC33:Shower", "Shower", "part", "default", () => {
    const result = read(AutoMovieArchetypeShower.part());
    assertNear(result.weight!.mass, 85, "Shower mass");
    low(result, [-0.5075, 0, 0]);
    high(result, [0.5075, 2, 0.965]);
  }],
  ["AC33:Tap", "Tap", "part", "default", () => {
    const result = read(AutoMovieArchetypeTap.part());
    assertNear(result.weight!.mass, 1, "Tap mass");
  }],
  ["AC33:Toilet", "Toilet", "part", "default", () => {
    const result = read(AutoMovieArchetypeToilet.part());
    assertNear(result.weight!.mass, 38, "Toilet mass");
  }],
  ["AC33:Washbasin", "Washbasin", "part", "default", () => {
    const result = read(AutoMovieArchetypeWashbasin.part());
    assertNear(result.weight!.mass, 16, "Washbasin mass");
    low(result, [-0.27, 0.593, 0]);
    high(result, [0.27, 1.0345, 0.46]);
  }],
  ["AC33:WashingMachine", "WashingMachine", "part", "default", () => {
    const result = read(AutoMovieArchetypeWashingMachine.part());
    assertNear(result.weight!.mass, 66.3, "WashingMachine mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), [ "dialFace", "doorGrip", "drumAperture", "drumEntry", "drumSeat", "loadMouth", "top", ]);
  }],
  ["AC33:BunkBed", "BunkBed", "part", "default", () => {
    const result = read(AutoMovieArchetypeBunkBed.part());
    assertNear(result.weight!.mass, 55, "BunkBed mass");
    low(result, [-0.485, 0, -1.03]);
    high(result, [0.485, 1.57, 1.03]);
  }],
  ["AC33:Gurney", "Gurney", "part", "default", () => {
    const result = read(AutoMovieArchetypeGurney.part());
    assertNear(result.weight!.mass, 100, "Gurney mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), ["leftSide", "rightSide", "top"]);
  }],
  ["AC33:HospitalBed", "HospitalBed", "part", "default", () => {
    const result = read(AutoMovieArchetypeHospitalBed.part());
    assertNear(result.weight!.mass, 200, "HospitalBed mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), [ "backrest", "leftRailGrip", "leftSide", "rightRailGrip", "rightSide", "top", ]);
  }],
  ["AC35:BowlingLane", "BowlingLane", "part", "default", () => {
    const result = read(AutoMovieArchetypeBowlingLane.part());
    assertNear(result.weight!.mass, 1000, "BowlingLane mass");
  }],
  ["AC35:CueTable", "CueTable", "part", "default", () => {
    const result = read(AutoMovieArchetypeCueTable.part());
    assertNear(result.weight!.mass, 300, "CueTable mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), [ "footLeftPocket", "footRail", "footRightPocket", "headLeftPocket", "headRail", "headRightPocket", "leftPocket", "leftRail", "rightPocket", "rightRail", "top", ]);
  }],
  ["AC35:PadelCourt", "PadelCourt", "part", "default", () => {
    const result = read(AutoMovieArchetypePadelCourt.part());
    assertNear(result.weight!.mass, 8000, "PadelCourt mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), ["end", "far", "net"]);
  }],
  ["AC35:SquashCourt", "SquashCourt", "part", "default", () => {
    const result = read(AutoMovieArchetypeSquashCourt.part());
    assertNear(result.weight!.mass, 20000, "SquashCourt mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), ["back", "face", "t", "tin"]);
  }],
  ["AC35:TableTennisTable", "TableTennisTable", "part", "default", () => {
    const result = read(AutoMovieArchetypeTableTennisTable.part());
    assertNear(result.weight!.mass, 130, "TableTennisTable mass");
    assert.deepEqual(result.sites!.map(({ id }) => id).sort(), ["end", "far", "net", "top"]);
  }],
  ["AC35:Dart", "Dart", "part", "default", () => {
    const result = read(AutoMovieArchetypeDart.part());
    assertNear(result.weight!.mass, 0.022, "Dart mass");
  }],
  ["AC35:RelayBaton", "RelayBaton", "part", "default", () => {
    const result = read(AutoMovieArchetypeRelayBaton.part());
    assertNear(result.weight!.mass, 0.05, "RelayBaton mass");
  }],
  ["AC35:PuttingGreen", "PuttingGreen", "part", "default", () => {
    const result = read(AutoMovieArchetypePuttingGreen.part());
    assertNear(result.weight!.mass, 1000, "PuttingGreen mass");
  }],
  ["AC35:StartingGate", "StartingGate", "part", "default", () => {
    const result = read(AutoMovieArchetypeStartingGate.part());
    assertNear(result.weight!.mass, 3500, "StartingGate mass");
  }],
  ["AC38:StageBayonet", "StageBayonet", "part", "default", () => {
    const result = read(AutoMovieArchetypeStageBayonet.part());
    assertNear(result.weight!.mass, 0.12, "StageBayonet mass");
  }],
  ["AC38:StageCasing", "StageCasing", "part", "default", () => {
    const result = read(AutoMovieArchetypeStageCasing.part());
    assertNear(result.weight!.mass, 0.013, "StageCasing mass");
  }],
  ["AC38:StageMatchlock", "StageMatchlock", "part", "default", () => {
    const result = read(AutoMovieArchetypeStageMatchlock.part());
    assertNear(result.weight!.mass, 4.5, "StageMatchlock mass");
  }],
] as const;
