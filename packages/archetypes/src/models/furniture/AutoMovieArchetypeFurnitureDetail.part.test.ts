import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeBarrel as Barrel } from "./AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBookcase as Bookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeBunkBed as BunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeConsole as Console } from "./AutoMovieArchetypeConsole";
import { AutoMovieArchetypeCrib as Crib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeDrawerUnit as DrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeFloorCushion as FloorCushion } from "./AutoMovieArchetypeFloorCushion";
import { AutoMovieArchetypeGarmentStorage as GarmentStorage } from "./AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeGurney as Gurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHighChair as HighChair } from "./AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeHingedCabinet as HingedCabinet } from "./AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeHospitalBed as HospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeLectern as Lectern } from "./AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLoad as Load } from "./AutoMovieArchetypeLoad";
import { AutoMovieArchetypeMattress as Mattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed as PlatformBed } from "./AutoMovieArchetypePlatformBed";
import { AutoMovieArchetypeRetailCheckout as RetailCheckout } from "./AutoMovieArchetypeRetailCheckout";
import { AutoMovieArchetypeSafe as Safe } from "./AutoMovieArchetypeSafe";
import { AutoMovieArchetypeSeat as Seat } from "./AutoMovieArchetypeSeat";
import { AutoMovieArchetypeShowcase as Showcase } from "./AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage as Storage } from "./AutoMovieArchetypeStorage";
import { AutoMovieArchetypeTable as Table } from "./AutoMovieArchetypeTable";

test("preserves physical invariants and draws richer high detail across seating, beds and tables", (): void => {
  for (const [label, part] of [
    ["BunkBed", BunkBed.part()],
    ["Console", Console.part()],
    ["Crib", Crib.part()],
    ["FloorCushion", FloorCushion.part()],
    ["Gurney", Gurney.part()],
    ["HighChair", HighChair.part()],
    ["HospitalBed", HospitalBed.part()],
    ["Lectern", Lectern.part()],
    ["Mattress", Mattress.part()],
    ["PlatformBed", PlatformBed.part()],
    ["Seat", Seat.part()],
    ["Table", Table.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across storage, barrels and checkout", (): void => {
  for (const [label, part] of [
    ["Barrel", Barrel.part()],
    ["Bookcase", Bookcase.part()],
    ["DrawerUnit", DrawerUnit.part()],
    ["GarmentStorage", GarmentStorage.part()],
    ["HingedCabinet", HingedCabinet.part()],
    ["Load", Load.part()],
    ["RetailCheckout", RetailCheckout.part()],
    ["Safe", Safe.part()],
    ["Showcase", Showcase.part()],
    ["Storage", Storage.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});
