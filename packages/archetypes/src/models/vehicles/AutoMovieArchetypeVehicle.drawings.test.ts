import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHelicopter } from "./air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "./air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeBicycle } from "./land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCarriage } from "./land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeChariot } from "./land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeMotorcycle } from "./land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "./land/AutoMovieArchetypePram";
import { AutoMovieArchetypeRickshaw } from "./land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeSeatbeltTongue } from "./land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeShoppingTrolley } from "./land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "./land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow } from "./land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeCableCar } from "./rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage } from "./rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "./rail/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeBoat } from "./water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./water/AutoMovieArchetypeCanoe";
import { AutoMovieArchetypeCanoePaddle } from "./water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDeck } from "./water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeDinghy } from "./water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "./water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "./water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle } from "./water/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypePullingBoat } from "./water/AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./water/AutoMovieArchetypeRowboat";
import { AutoMovieArchetypeScenicShip } from "./water/AutoMovieArchetypeScenicShip";

interface IDrawingCase {
  readonly name: string;
  readonly solid: string;
  readonly secondSolid?: string;
  readonly make: (options: {
    drawings: Record<string, IAutoMoviePartLeaf["drawing"]>;
  }) => IAutoMoviePartAssembly;
}

const cases: readonly IDrawingCase[] = [
  { name: "fitted sweeps", solid: "body-thwart0", secondSolid: "leftFeather1-blade", make: AutoMovieArchetypePullingBoat.part },
  { name: "Helicopter", solid: "body-roof", make: AutoMovieArchetypeHelicopter.part },
  { name: "Spacecraft", solid: "body-deck", make: AutoMovieArchetypeSpacecraft.part },
  { name: "CableCar", solid: "hanger-deck", make: AutoMovieArchetypeCableCar.part },
  { name: "RailPlatform", solid: "body-strip", make: AutoMovieArchetypeRailPlatform.part },
  { name: "RailCarriage", solid: "body-strip", make: (options) => AutoMovieArchetypeRailCarriage.partPlatform(options) },
  { name: "Bicycle", solid: "leftSpindle-pedal", make: AutoMovieArchetypeBicycle.part },
  { name: "Pram", solid: "body-bassinet", make: AutoMovieArchetypePram.part },
  { name: "Motorcycle", solid: "body-seat", make: (options) => AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", ...options }) },
  { name: "SeatbeltTongue", solid: "body-grip", make: AutoMovieArchetypeSeatbeltTongue.part },
  { name: "Carriage", solid: "body-axle", make: AutoMovieArchetypeCarriage.part },
  { name: "Chariot", solid: "body-axle", make: AutoMovieArchetypeChariot.part },
  { name: "HorseCart", solid: "body-axle", make: AutoMovieArchetypeHorseCart.part },
  { name: "Limber", solid: "body-axle", make: AutoMovieArchetypeLimber.part },
  { name: "Rickshaw", solid: "body-axle", make: AutoMovieArchetypeRickshaw.part },
  { name: "Wagon", solid: "body-axle", make: AutoMovieArchetypeWagon.part },
  { name: "ShoppingTrolley", solid: "body-handle", make: AutoMovieArchetypeShoppingTrolley.part },
  { name: "Wheelbarrow", solid: "body-tray", make: AutoMovieArchetypeWheelbarrow.part },
  { name: "Boat", solid: "leftFeather-blade", make: (options) => AutoMovieArchetypeBoat.part({ kind: "rowboat", ...options }) },
  { name: "Rowboat", solid: "body-floor", make: AutoMovieArchetypeRowboat.part },
  { name: "Canoe", solid: "body-floor", make: AutoMovieArchetypeCanoe.part },
  { name: "PullingBoat", solid: "body-floor", make: (options) => AutoMovieArchetypePullingBoat.part({ thwarts: 2, length: 6, ...options }) },
  { name: "Deck", solid: "body-plate", make: AutoMovieArchetypeDeck.part },
  { name: "Dinghy", solid: "daggerboard-board", make: AutoMovieArchetypeDinghy.part },
  { name: "DoubleScull", solid: "body-fin", make: AutoMovieArchetypeDoubleScull.part },
  { name: "Kayak", solid: "body-seatPan", make: AutoMovieArchetypeKayak.part },
  { name: "KayakPaddle", solid: "body-ferrule", make: AutoMovieArchetypeKayakPaddle.part },
  { name: "CanoePaddle", solid: "body-topGrip", make: AutoMovieArchetypeCanoePaddle.part },
  { name: "ScenicShip", solid: "body-sternRail", make: (options) => AutoMovieArchetypeScenicShip.part({ kind: "squareSail", ...options }) },
];

for (const { name, solid, secondSolid, make } of cases)
  test(`vehicle drawing for ${name} changes only ${[solid, secondSolid].filter(Boolean).join(" and ")} in high detail`, () => {
    const targets = secondSolid === undefined ? [solid] : [solid, secondSolid];
    const model = (inset: number) => make({
      drawings: Object.fromEntries(targets.map((id) => [
        id, { type: "bevel" as const, width: 0.14, height: 0.04, depth: 0.09, inset },
      ])),
    });
    const shallow = model(0.002);
    const deep = model(0.009);
    const fixture = openPartFixture({
      shallow: { part: shallow, detail: "high" },
      deep: { part: deep, detail: "high" },
      plain: shallow,
      low: { part: deep, detail: "low" },
    });
    try {
      const parts = (id: string) => requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts;
      const first = parts("shallow");
      const second = parts("deep");
      assert.equal(second.length, first.length);
      const changed: string[] = [];
      for (const [index, item] of first.entries()) {
        const next = second[index]!;
        assert.equal(next.id, item.id);
        assert.deepEqual(next.transform, item.transform);
        if (!isDeepStrictEqual(item.geometry, next.geometry)) changed.push(item.id);
      }
      assert.equal(changed.length, targets.length, JSON.stringify(changed));
      const owners = changed.map((id) => id.split(":[")[0]!.split(":").at(-1));
      assert.deepEqual(owners.sort(), targets.sort());
      assert.deepEqual(parts("plain"), parts("low"));
      const mass = fixture.weigh("plain");
      const sites = fixture.sites("plain");
      for (const id of ["shallow", "deep"]) {
        assert.deepEqual(fixture.weigh(id), mass);
        assert.deepEqual(fixture.sites(id), sites);
      }
    } finally {
      fixture.close();
    }
  });

test("a fitted pulling boat reports unknown targets on either assembly", () => {
  for (const key of ["body-thwart12", "leftFeather12-blade"])
    refusePart(AutoMovieArchetypePullingBoat.part({
      drawings: { [key]: { type: "bevel", width: 0.14, height: 0.04, depth: 0.09, inset: 0.002 } },
    }), new RegExp(key));
});
