import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartMassChange } from "../../../internal/test/parts/assertPartMassChange";
import { AutoMovieArchetypeAshtray as Ashtray } from "./AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBarHospitality as BarHospitality } from "./AutoMovieArchetypeBarHospitality";
import { AutoMovieArchetypeBook as Book } from "./AutoMovieArchetypeBook";
import { AutoMovieArchetypeCandle as Candle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeChopsticks as Chopsticks } from "./AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClayWorkpiece as ClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeCleaning as Cleaning } from "./AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeComb as Comb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeCompactMirror as CompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeCookingPot as CookingPot } from "./AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeDeskTools as DeskTools } from "./AutoMovieArchetypeDeskTools";
import { AutoMovieArchetypeFood as Food } from "./AutoMovieArchetypeFood";
import { AutoMovieArchetypeFoodPortion as FoodPortion } from "./AutoMovieArchetypeFoodPortion";
import { AutoMovieArchetypeFork as Fork } from "./AutoMovieArchetypeFork";
import { AutoMovieArchetypeFryingPan as FryingPan } from "./AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHairCare as HairCare } from "./AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeHammock as Hammock } from "./AutoMovieArchetypeHammock";
import { AutoMovieArchetypeIroningSet as IroningSet } from "./AutoMovieArchetypeIroningSet";
import { AutoMovieArchetypeKitchenUtensil as KitchenUtensil } from "./AutoMovieArchetypeKitchenUtensil";
import { AutoMovieArchetypeLadle as Ladle } from "./AutoMovieArchetypeLadle";
import { AutoMovieArchetypeLighter as Lighter } from "./AutoMovieArchetypeLighter";
import { AutoMovieArchetypeMakeupItem as MakeupItem } from "./AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypePendantLamp as PendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypePillow as Pillow } from "./AutoMovieArchetypePillow";
import { AutoMovieArchetypePotteryWheel as PotteryWheel } from "./AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeRitualProps as RitualProps } from "./AutoMovieArchetypeRitualProps";
import { AutoMovieArchetypeSculptingStand as SculptingStand } from "./AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeServingTray as ServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeSpoon as Spoon } from "./AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeStandingLamp as StandingLamp } from "./AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTabletopSocialProps as TabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTableware as Tableware } from "./AutoMovieArchetypeTableware";
import { AutoMovieArchetypeTissue as Tissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox as TissueBox } from "./AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeVacuumCleaner as VacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";
import { AutoMovieArchetypeWallClock as WallClock } from "./AutoMovieArchetypeWallClock";

const cases: readonly [string, number, (kg: number) => IAutoMoviePartAssembly][] = [
  ["Ashtray", 0.36, (kg) => Ashtray.part({ kg })],
  ["BarHospitality", 0.54, (kg) => BarHospitality.part({ kg })],
  ["Book", 0.34, (kg) => Book.part({ kg })],
  ["Candle", 0.19, (kg) => Candle.part({ kg })],
  ["Chopsticks", 0.028, (kg) => Chopsticks.part({ kg })],
  ["ClayWorkpiece", 0.77, (kg) => ClayWorkpiece.part({ kg })],
  ["Cleaning", 0.13, (kg) => Cleaning.part({ kg })],
  ["Comb", 0.042, (kg) => Comb.part({ kg })],
  ["CompactMirror", 0.13, (kg) => CompactMirror.part({ kg })],
  ["CookingPot", 1.34, (kg) => CookingPot.part({ kg })],
  ["DeskTools", 0.31, (kg) => DeskTools.part({ kg })],
  ["Food", 0.28, (kg) => Food.part({ kg })],
  ["FoodPortion", 0.19, (kg) => FoodPortion.part({ kg })],
  ["Fork", 0.067, (kg) => Fork.part({ kg })],
  ["FryingPan", 1.27, (kg) => FryingPan.part({ kg })],
  ["HairCare", 0.148, (kg) => HairCare.part({ kg })],
  ["Hammock", 1.46, (kg) => Hammock.part({ kg })],
  ["IroningSet", 1.23, (kg) => IroningSet.part({ kg })],
  ["KitchenUtensil", 0.073, (kg) => KitchenUtensil.part({ kg })],
  ["Ladle", 0.15, (kg) => Ladle.part({ kg })],
  ["Lighter", 0.033, (kg) => Lighter.part({ kg })],
  ["MakeupItem", 0.098, (kg) => MakeupItem.part({ kg })],
  ["PendantLamp", 1.3, (kg) => PendantLamp.part({ kg })],
  ["Pillow", 0.74, (kg) => Pillow.part({ kg })],
  ["PotteryWheel", 22, (kg) => PotteryWheel.part({ kg })],
  ["RitualProps", 0.93, (kg) => RitualProps.part({ kg })],
  ["SculptingStand", 11.2, (kg) => SculptingStand.part({ kg })],
  ["ServingTray", 0.65, (kg) => ServingTray.part({ kg })],
  ["Spoon", 0.039, (kg) => Spoon.part({ kg })],
  ["StandingLamp", 4.32, (kg) => StandingLamp.part({ kg })],
  ["TabletopSocialProps", 0.106, (kg) => TabletopSocialProps.part({ kg })],
  ["Tableware", 0.68, (kg) => Tableware.part({ kg })],
  ["Tissue", 0.0023, (kg) => Tissue.part({ kg })],
  ["TissueBox", 0.227, (kg) => TissueBox.part({ kg })],
  ["VacuumCleaner", 6.2, (kg) => VacuumCleaner.part({ kg })],
  ["WallClock", 1.14, (kg) => WallClock.part({ kg })],
];

test.each(cases)("%s carries a different mass without resizing the household", (_, kg, part) => {
  assertPartMassChange(part, kg);
});
