import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeAircraft as Aircraft } from "./air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter as Helicopter } from "./air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft as Spacecraft } from "./air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeBicycle as Bicycle } from "./land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar as Car } from "./land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCarriage as Carriage } from "./land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart as Cart } from "./land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot as Chariot } from "./land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged as Dragged } from "./land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart as HorseCart } from "./land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber as Limber } from "./land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench as LugWrench } from "./land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeMotorcycle as Motorcycle } from "./land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram as Pram } from "./land/AutoMovieArchetypePram";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "./land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeSeatbeltTongue as SeatbeltTongue } from "./land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeServiceJack as ServiceJack } from "./land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "./land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "./land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeTransitBus as TransitBus } from "./land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWagon as Wagon } from "./land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "./land/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub as WheelHub } from "./land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelModule as WheelModule } from "./land/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeWheelService as WheelService } from "./land/AutoMovieArchetypeWheelService";
import { AutoMovieArchetypeWheelbarrow as Wheelbarrow } from "./land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair as Wheelchair } from "./land/AutoMovieArchetypeWheelchair";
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

test("preserves physical invariants and draws richer high detail across air and rail vehicles", (): void => {
  for (const [label, part] of [
    ["Aircraft", Aircraft.part()],
    ["Helicopter", Helicopter.part()],
    ["Spacecraft", Spacecraft.part()],
    ["CableCar", CableCar.part()],
    ["RailCarriage", RailCarriage.part()],
    ["RailPlatform", RailPlatform.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across watercraft", (): void => {
  for (const [label, part] of [
    ["Boat", Boat.part()],
    ["Canoe", Canoe.part()],
    ["CanoePaddle", CanoePaddle.part()],
    ["Deck", Deck.part()],
    ["Dinghy", Dinghy.part()],
    ["DoubleScull", DoubleScull.part()],
    ["Kayak", Kayak.part()],
    ["KayakPaddle", KayakPaddle.part()],
    ["PullingBoat", PullingBoat.part()],
    ["Rowboat", Rowboat.part()],
    ["ScenicShip", ScenicShip.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across road, wheeled and service vehicles", (): void => {
  for (const [label, part] of [
    ["Bicycle", Bicycle.part()],
    ["Car", Car.part()],
    ["Carriage", Carriage.part()],
    ["Cart", Cart.part()],
    ["Chariot", Chariot.part()],
    ["Dragged", Dragged.part()],
    ["HorseCart", HorseCart.part()],
    ["Limber", Limber.part()],
    ["LugWrench", LugWrench.part()],
    ["Motorcycle", Motorcycle.part()],
    ["Pram", Pram.part()],
    ["Rickshaw", Rickshaw.part()],
    ["SeatbeltTongue", SeatbeltTongue.part()],
    ["ServiceJack", ServiceJack.part()],
    ["ServiceWheel", ServiceWheel.part()],
    ["ShoppingTrolley", ShoppingTrolley.part()],
    ["TransitBus", TransitBus.part()],
    ["Wagon", Wagon.part()],
    ["WheelFastener", WheelFastener.part()],
    ["WheelHub", WheelHub.part()],
    ["WheelModule.compose", WheelModule.compose()],
    ["WheelModule.caster", WheelModule.caster()],
    ["WheelModule.helm", WheelModule.helm()],
    ["WheelModule.pairedAxle", WheelModule.pairedAxle()],
    ["WheelService.partWheel", WheelService.partWheel()],
    ["Wheelbarrow", Wheelbarrow.part()],
    ["Wheelchair", Wheelchair.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});
