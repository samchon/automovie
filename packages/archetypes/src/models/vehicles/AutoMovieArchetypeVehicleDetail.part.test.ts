import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeAircraft } from "./air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "./air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "./air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeBicycle } from "./land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "./land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCarriage } from "./land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "./land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged } from "./land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart } from "./land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench } from "./land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeMotorcycle } from "./land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "./land/AutoMovieArchetypePram";
import { AutoMovieArchetypeRickshaw } from "./land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeSeatbeltTongue } from "./land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeServiceJack } from "./land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "./land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley } from "./land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeTransitBus } from "./land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWagon } from "./land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener } from "./land/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "./land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelModule } from "./land/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeWheelService } from "./land/AutoMovieArchetypeWheelService";
import { AutoMovieArchetypeWheelbarrow } from "./land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair } from "./land/AutoMovieArchetypeWheelchair";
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

test("preserves physical invariants and draws richer high detail across air and rail vehicles", (): void => {
  for (const [label, part] of [
    ["Aircraft", AutoMovieArchetypeAircraft.part()],
    ["Helicopter", AutoMovieArchetypeHelicopter.part()],
    ["Spacecraft", AutoMovieArchetypeSpacecraft.part()],
    ["CableCar", AutoMovieArchetypeCableCar.part()],
    ["RailCarriage", AutoMovieArchetypeRailCarriage.part()],
    ["RailPlatform", AutoMovieArchetypeRailPlatform.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across watercraft", (): void => {
  for (const [label, part] of [
    ["Boat", AutoMovieArchetypeBoat.part()],
    ["Canoe", AutoMovieArchetypeCanoe.part()],
    ["CanoePaddle", AutoMovieArchetypeCanoePaddle.part()],
    ["Deck", AutoMovieArchetypeDeck.part()],
    ["Dinghy", AutoMovieArchetypeDinghy.part()],
    ["DoubleScull", AutoMovieArchetypeDoubleScull.part()],
    ["Kayak", AutoMovieArchetypeKayak.part()],
    ["KayakPaddle", AutoMovieArchetypeKayakPaddle.part()],
    ["PullingBoat", AutoMovieArchetypePullingBoat.part()],
    ["Rowboat", AutoMovieArchetypeRowboat.part()],
    ["ScenicShip", AutoMovieArchetypeScenicShip.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across road, wheeled and service vehicles", (): void => {
  for (const [label, part] of [
    ["Bicycle", AutoMovieArchetypeBicycle.part()],
    ["Car", AutoMovieArchetypeCar.part()],
    ["Carriage", AutoMovieArchetypeCarriage.part()],
    ["Cart", AutoMovieArchetypeCart.part()],
    ["Chariot", AutoMovieArchetypeChariot.part()],
    ["Dragged", AutoMovieArchetypeDragged.part()],
    ["HorseCart", AutoMovieArchetypeHorseCart.part()],
    ["Limber", AutoMovieArchetypeLimber.part()],
    ["LugWrench", AutoMovieArchetypeLugWrench.part()],
    ["Motorcycle", AutoMovieArchetypeMotorcycle.part()],
    ["Pram", AutoMovieArchetypePram.part()],
    ["Rickshaw", AutoMovieArchetypeRickshaw.part()],
    ["SeatbeltTongue", AutoMovieArchetypeSeatbeltTongue.part()],
    ["ServiceJack", AutoMovieArchetypeServiceJack.part()],
    ["ServiceWheel", AutoMovieArchetypeServiceWheel.part()],
    ["ShoppingTrolley", AutoMovieArchetypeShoppingTrolley.part()],
    ["TransitBus", AutoMovieArchetypeTransitBus.part()],
    ["Wagon", AutoMovieArchetypeWagon.part()],
    ["WheelFastener", AutoMovieArchetypeWheelFastener.part()],
    ["WheelHub", AutoMovieArchetypeWheelHub.part()],
    ["WheelModule.compose", AutoMovieArchetypeWheelModule.compose()],
    ["WheelModule.caster", AutoMovieArchetypeWheelModule.caster()],
    ["WheelModule.helm", AutoMovieArchetypeWheelModule.helm()],
    ["WheelModule.pairedAxle", AutoMovieArchetypeWheelModule.pairedAxle()],
    ["WheelService.partWheel", AutoMovieArchetypeWheelService.partWheel()],
    ["Wheelbarrow", AutoMovieArchetypeWheelbarrow.part()],
    ["Wheelchair", AutoMovieArchetypeWheelchair.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});
