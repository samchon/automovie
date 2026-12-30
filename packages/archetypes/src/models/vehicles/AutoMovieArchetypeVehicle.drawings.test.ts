import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHelicopter as Helicopter } from "./air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft as Spacecraft } from "./air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeBicycle as Bicycle } from "./land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCarriage as Carriage } from "./land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeChariot as Chariot } from "./land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart as HorseCart } from "./land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber as Limber } from "./land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeMotorcycle as Motorcycle } from "./land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram as Pram } from "./land/AutoMovieArchetypePram";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "./land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeSeatbeltTongue as SeatbeltTongue } from "./land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "./land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon as Wagon } from "./land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow as Wheelbarrow } from "./land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeCableCar as CableCar } from "./rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage as RailCarriage } from "./rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform as RailPlatform } from "./rail/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeBoat as Boat } from "./water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe as Canoe } from "./water/AutoMovieArchetypeCanoe";
import { AutoMovieArchetypeCanoePaddle as CanoePaddle } from "./water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDeck as Deck } from "./water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeDinghy as Dinghy } from "./water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull as DoubleScull } from "./water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak as Kayak } from "./water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle as KayakPaddle } from "./water/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypePullingBoat as PullingBoat } from "./water/AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat as Rowboat } from "./water/AutoMovieArchetypeRowboat";
import { AutoMovieArchetypeScenicShip as ScenicShip } from "./water/AutoMovieArchetypeScenicShip";

interface IDrawingCase {
  readonly name: string;
  readonly solid: string;
  readonly secondSolid?: string;
  readonly make: (options: {
    drawings: Record<string, IAutoMoviePartLeaf["drawing"]>;
  }) => IAutoMoviePartAssembly;
}

const cases: readonly IDrawingCase[] = [
  { name: "fitted sweeps", solid: "body-thwart0", secondSolid: "leftFeather1-blade", make: PullingBoat.part },
  { name: "Helicopter", solid: "body-roof", make: Helicopter.part },
  { name: "Spacecraft", solid: "body-deck", make: Spacecraft.part },
  { name: "CableCar", solid: "hanger-deck", make: CableCar.part },
  { name: "RailPlatform", solid: "body-strip", make: RailPlatform.part },
  { name: "RailCarriage", solid: "body-strip", make: (options) => RailCarriage.partPlatform(options) },
  { name: "Bicycle", solid: "leftSpindle-pedal", make: Bicycle.part },
  { name: "Pram", solid: "body-bassinet", make: Pram.part },
  { name: "Motorcycle", solid: "body-seat", make: (options) => Motorcycle.part({ kind: "motorcycle", ...options }) },
  { name: "SeatbeltTongue", solid: "body-grip", make: SeatbeltTongue.part },
  { name: "Carriage", solid: "body-axle", make: Carriage.part },
  { name: "Chariot", solid: "body-axle", make: Chariot.part },
  { name: "HorseCart", solid: "body-axle", make: HorseCart.part },
  { name: "Limber", solid: "body-axle", make: Limber.part },
  { name: "Rickshaw", solid: "body-axle", make: Rickshaw.part },
  { name: "Wagon", solid: "body-axle", make: Wagon.part },
  { name: "ShoppingTrolley", solid: "body-handle", make: ShoppingTrolley.part },
  { name: "Wheelbarrow", solid: "body-tray", make: Wheelbarrow.part },
  { name: "Boat", solid: "leftFeather-blade", make: (options) => Boat.part({ kind: "rowboat", ...options }) },
  { name: "Rowboat", solid: "body-floor", make: Rowboat.part },
  { name: "Canoe", solid: "body-floor", make: Canoe.part },
  { name: "PullingBoat", solid: "body-floor", make: (options) => PullingBoat.part({ thwarts: 2, length: 6, ...options }) },
  { name: "Deck", solid: "body-plate", make: Deck.part },
  { name: "Dinghy", solid: "daggerboard-board", make: Dinghy.part },
  { name: "DoubleScull", solid: "body-fin", make: DoubleScull.part },
  { name: "Kayak", solid: "body-seatPan", make: Kayak.part },
  { name: "KayakPaddle", solid: "body-ferrule", make: KayakPaddle.part },
  { name: "CanoePaddle", solid: "body-topGrip", make: CanoePaddle.part },
  { name: "ScenicShip", solid: "body-sternRail", make: (options) => ScenicShip.part({ kind: "squareSail", ...options }) },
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
    refusePart(PullingBoat.part({
      drawings: { [key]: { type: "bevel", width: 0.14, height: 0.04, depth: 0.09, inset: 0.002 } },
    }), new RegExp(key));
});
