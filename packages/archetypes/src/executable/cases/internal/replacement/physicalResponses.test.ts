import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBeerTap } from "../../../../templates/architecture/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeCellFront } from "../../../../templates/architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeCrowdBarrier } from "../../../../templates/architecture/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeWindowCovering } from "../../../../templates/architecture/AutoMovieArchetypeWindowCovering";
import { AutoMovieArchetypeDrumKit } from "../../../../templates/music/AutoMovieArchetypeDrumKit";
import { AutoMovieArchetypeUprightPiano } from "../../../../templates/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeWoodworkingTool } from "../../../../templates/props/tool/AutoMovieArchetypeWoodworkingTool";
import { AutoMovieArchetypeKendoTare } from "../../../../templates/sport/equipment/AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeRacket } from "../../../../templates/sport/equipment/AutoMovieArchetypeRacket";
import { AutoMovieArchetypeSurfboard } from "../../../../templates/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeTarget } from "../../../../templates/sport/field/AutoMovieArchetypeTarget";
import { AutoMovieArchetypeAircraft } from "../../../../templates/vehicles/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeBoat } from "../../../../templates/vehicles/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeDeck } from "../../../../templates/vehicles/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeKayakPaddle } from "../../../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypePram } from "../../../../templates/vehicles/AutoMovieArchetypePram";
import { AutoMovieArchetypeRowboat } from "../../../../templates/vehicles/AutoMovieArchetypeRowboat";
import { AutoMovieArchetypeSpacecraft } from "../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function product(part: IAutoMoviePartAssembly, state: Record<string, number> = {}) {
  const result = readPartProducts(compiler, part, state);
  assert.deepEqual(result.errors, []);
  return result;
}

test("CellFront publishes seven separately keyed ports and bars at four inch centres", () => {
  const grille = product(AutoMovieArchetypeCellFront.part());
  const bars = Array.from({ length: 7 }, (_, i) => "bar" + (i + 1));
  assert.deepEqual(Object.keys(grille.ports!).sort(), [...bars, "base"]);
  assert.deepEqual(grille.sites!.map(({ id }) => id).sort(), bars);
  const xs = bars.map((id) => grille.ports![id]!.xyz[0]).sort((a, b) => a - b);
  xs.forEach((x, i) => assertNear(x, (i - 3) * 0.1016, bars[i]!));
  assertNear(grille.dimensions!.brace!, 0.3048, "brace spacing");
  assertNear(grille.weight!.mass, 52.5, "seven bar allowances");
});

for (const side of ["left", "right"]) {
  test(`BeerTap ${side} lever moves independently above its fixed outlet`, () => {
    const tap = AutoMovieArchetypeBeerTap.part();
    const rest = product(tap);
    const pull = side + "Pull";
    const moved = product(tap, { [pull]: 20 });
    assert.equal(moved.controls![pull], 20);
    assert.notDeepEqual(moved.ports![side + "Tap"]!.xyz, rest.ports![side + "Tap"]!.xyz);
    assert.deepEqual(moved.ports![side + "Mouth"], rest.ports![side + "Mouth"]);
    assert.equal(moved.controls![side === "left" ? "rightPull" : "leftPull"], 0);
  });

  test(`WindowCovering ${side} hooks share travel and keep the last ring fixed`, () => {
    const curtain = AutoMovieArchetypeWindowCovering.part({ kind: "curtain" });
    const sign = side === "left" ? 1 : -1;
    readPart(curtain, (fixture) => {
      for (let i = 0; i <= 10; ++i)
        fixture.shifts(side + "Hook" + i, { track: 0.2 }, [sign * (10 - i) * 0.02, 0, 0]);
    });
  });
}

test("Pram fixed front wheels omit the optional brake by default", () => {
  const pram = AutoMovieArchetypePram.part({ frontWheels: "fixed" });
  assert.ok(!product(pram).sites!.some(({ id }) => id === "brakePedal"));
  readPart(pram, (fixture) => fixture.omits("brake"));
});

test("Pram fitted brake moves its pedal through the authored travel", () => {
  const pram = AutoMovieArchetypePram.part({ frontWheels: "fixed",
    brake: { travel: 25, pedalLength: 0.12, pedalWidth: 0.08 } });
  assert.equal(product(pram).controls!.brake, 0);
  assert.equal(product(pram, { brake: 25 }).controls!.brake, 25);
  readObjects({ pram }, ({ site }) => {
    assert.notDeepEqual(site("pram", "brakePedal").at, site("pram", "brakePedal", { brake: 25 }).at);
  });
});

for (const name of ["hangLeft", "hangMiddle", "hangRight"])
  test(`KendoTare ${name} rotates the flap and leaves the wear site fixed`, () => {
    const tare = AutoMovieArchetypeKendoTare.part();
    const rest = product(tare);
    assert.ok(Object.hasOwn(rest.controls!, name));
    assert.equal(rest.controls![name], 0);
    const state = { [name]: 15 };
    assert.equal(product(tare, state).controls![name], 15);
    readObjects({ tare }, ({ site, port }) => {
      assert.deepEqual(site("tare", "wear", state), site("tare", "wear"));
      assert.notDeepEqual(port("tare", "joint:" + name, state).along, port("tare", "joint:" + name).along);
    });
  });

test("DrumKit pedal moves the plate and closes half the hi-hat gap", () => {
  const kit = AutoMovieArchetypeDrumKit.part();
  const state = { hiHatPedal: 6 };
  const rest = product(kit);
  const moved = product(kit, state);
  assert.equal(rest.controls!.hiHatPedal, 0);
  assert.equal(rest.controls!.hiHatRod, 0);
  assert.equal(moved.controls!.hiHatPedal, 6);
  assertNear(moved.controls!.hiHatRod!, 0.025, "rod");
  readObjects({ kit }, ({ site }) => {
    assert.notDeepEqual(site("kit", "hiHatPlate", state).at, site("kit", "hiHatPlate").at);
  });
});

for (const [column, elevator] of [[-0.12, -23], [0, 0], [0.15, 28]] as const)
  test(`Aircraft column at ${column} drives the paired column and elevator`, () => {
    const result = product(AutoMovieArchetypeAircraft.part(), { leftColumn: column });
    assertNear(result.controls!.rightColumn!, column, "other column");
    assertNear(result.controls!.elevator!, elevator, "elevator");
  });

test("Aircraft nose wheel axle stays parallel at neutral and follows steering", () => {
  const aircraft = AutoMovieArchetypeAircraft.part();
  readObjects({ aircraft }, ({ port }) => {
    for (const wheel of ["leftWheel", "rightWheel", "noseWheel"])
      assertTriple(port("aircraft", "joint:" + wheel).out, [1, 0, 0], wheel);
    for (const sign of [-1, 1]) {
      const radians = sign * 10 * Math.PI / 180;
      assertTriple(port("aircraft", "joint:noseWheel", { leftPedal: sign * 0.07 }).out,
        [Math.cos(radians), 0, -Math.sin(radians)], "steered axle");
    }
  });
});

for (const [name, build] of [
  ["Boat", () => AutoMovieArchetypeBoat.part({ kind: "rowboat", model: "thamesSkiff" })],
  ["Rowboat", () => AutoMovieArchetypeRowboat.part({ model: "thamesSkiff" })],
] as const) {
  test(`${name} adds the oars and locks outside the empty hull allowance`, () => {
    const boat = product(build());
    assert.ok(boat.weight!.mass > 85 * 0.45359237);
  });
  for (const side of ["left", "right"])
    test(`${name} ${side} tip follows feathering about the oar shaft`, () => {
      readObjects({ boat: build() }, ({ site }) => {
        const tip = side + "Tip";
        const rest = site("boat", tip);
        const moved = site("boat", tip, { [side + "Feather"]: 30 });
        assertTriple(moved.at, rest.at, "tip centre");
        assertTriple(moved.out, rest.out, "shaft axis");
        assertNear(rest.along.reduce((sum, x, i) => sum + x * moved.along[i]!, 0), Math.sqrt(3) / 2, "blade twist");
      });
    });
}

test("KayakPaddle feather preserves the span and rotates only the right blade", () => {
  readObjects({ paddle: AutoMovieArchetypeKayakPaddle.part() }, ({ site }) => {
    const left = site("paddle", "leftTip");
    const right = site("paddle", "rightTip");
    assertTriple(left.out, [1, 0, 0], "left normal");
    assertTriple(right.out, [-1, 0, 0], "right normal");
    assertTriple(right.at, [-left.at[0], 0, 0], "opposite end");
    for (const feather of [-15, 15]) {
      assert.deepEqual(site("paddle", "leftTip", { feather }), left);
      const turned = site("paddle", "rightTip", { feather });
      assertTriple(turned.at, right.at, "shaft end");
      const angle = feather * Math.PI / 180;
      assertTriple(turned.along, [0, Math.sin(angle), Math.cos(angle)], "feather angle");
    }
  });
});

test("Target dartboard has twenty sectors on each of four split rings", () => {
  const target = AutoMovieArchetypeTarget.part({ kind: "dartboard" });
  const expanded = AutoMovieGeometryModel.expandPartGroups(target, (finding) => assert.fail(JSON.stringify(finding)));
  const sectors = Object.keys(expanded.joins).filter((id) => /^ring[3-6]s\d+$/.test(id));
  assert.ok(product(target).ports!.face);
  assert.equal(sectors.length, 80);
  for (let ring = 3; ring <= 6; ++ring)
    for (let i = 0; i < 20; ++i)
      assert.equal(sectors.filter((id) => id.endsWith(`ring${ring}s${i}`)).length, 1);
});

test("UprightPiano keeps all 88 keys apart and the neighbouring white keys one step apart", () => {
  const piano = product(AutoMovieArchetypeUprightPiano.part());
  assert.equal(piano.boundRelations!.filter(({ type }) => type === "apart").length, 2);
  const keys = piano.sites!.filter(({ id }) => /^key\d+$/.test(id));
  assert.equal(keys.length, 88);
  for (const i of [3, 8]) {
    const centre = (n: number) => keys.find(({ id }) => id === "key" + n)!.frame.translation.x;
    assertNear(centre(i + 1) - centre(i), 0.165 / 7, "white centre spacing");
  }
});

test("CrowdBarrier reflects both feet and both posts across the central rail", () => {
  const barrier = AutoMovieArchetypeCrowdBarrier.part();
  const ports = { ...barrier.ports };
  for (const id of ["foot-left", "foot-right", "post-left", "post-right"])
    ports[id] = { use: id, name: "origin" };
  const placed = product({ ...barrier, ports });
  for (const member of ["foot", "post"]) {
    const [x, y, z] = placed.ports![member + "-left"]!.xyz;
    assert.ok(x > 0);
    assertTriple(placed.ports![member + "-right"]!.xyz, [-x, y, z], member);
  }
});

for (const [name, build] of [
  ["Deck", () => AutoMovieArchetypeDeck.part({ guard: "iso5480" })],
  ["Spacecraft", () => AutoMovieArchetypeSpacecraft.part({ engines: true })],
] as const)
  test(`${name} carries positive material mass without a prescribed total`, () => {
    const result = product(build());
    assert.ok(Number.isFinite(result.weight!.mass) && result.weight!.mass > 0);
  });

test("Surfboard only publishes rider stances at supplied offsets", () => {
  const bare = product(AutoMovieArchetypeSurfboard.part({ fins: "thruster" }));
  assert.ok(!bare.sites!.some(({ id }) => id === "frontStance" || id === "rearStance"));
  const fitted = product(AutoMovieArchetypeSurfboard.part({ fins: "thruster", frontFoot: 0.36, rearFoot: 0.29 }));
  for (const [name, z] of [["frontStance", -0.36], ["rearStance", 0.29]] as const)
    assertNear(fitted.sites!.find(({ id }) => id === name)!.frame.translation.z, z, name);
});

test("Racket publishes the grip, face, throat and sweet spot at their contact frames", () => {
  const racket = product(AutoMovieArchetypeRacket.part({ kind: "tennis" }));
  for (const name of ["grip", "face", "throat", "sweetSpot"]) {
    const { x, y, z } = racket.sites!.find(({ id }) => id === name)!.frame.translation;
    assertTriple(racket.ports![name]!.xyz, [x, y, z], name);
  }
});

for (const leaves of [0, 65])
  test(`WoodworkingTool refuses a tape with ${leaves} leaves`, () => {
    const tape = AutoMovieArchetypeWoodworkingTool.part({ kind: "measuringTape", leaves });
    const result = readPartProducts(compiler, tape);
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "range" && path.endsWith(".leaves") && value === leaves));
  });
