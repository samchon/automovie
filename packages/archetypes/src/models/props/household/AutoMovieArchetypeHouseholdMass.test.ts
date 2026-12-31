import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartMassChange } from "../../../internal/test/parts/assertPartMassChange";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBarHospitality } from "./AutoMovieArchetypeBarHospitality";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeDeskTools } from "./AutoMovieArchetypeDeskTools";
import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";
import { AutoMovieArchetypeFork } from "./AutoMovieArchetypeFork";
import { AutoMovieArchetypeFryingPan } from "./AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHairCare } from "./AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeHammock } from "./AutoMovieArchetypeHammock";
import { AutoMovieArchetypeIroningSet } from "./AutoMovieArchetypeIroningSet";
import { AutoMovieArchetypeKitchenUtensil } from "./AutoMovieArchetypeKitchenUtensil";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";
import { AutoMovieArchetypeMakeupItem } from "./AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";
import { AutoMovieArchetypeSculptingStand } from "./AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox } from "./AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeVacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";
import { AutoMovieArchetypeWallClock } from "./AutoMovieArchetypeWallClock";

const cases: readonly [string, number, (kg: number) => IAutoMoviePartAssembly][] = [
  ["Ashtray", 0.36, (kg) => AutoMovieArchetypeAshtray.part({ kg })],
  ["BarHospitality", 0.54, (kg) => AutoMovieArchetypeBarHospitality.part({ kg })],
  ["Book", 0.34, (kg) => AutoMovieArchetypeBook.part({ kg })],
  ["Candle", 0.19, (kg) => AutoMovieArchetypeCandle.part({ kg })],
  ["Chopsticks", 0.028, (kg) => AutoMovieArchetypeChopsticks.part({ kg })],
  ["ClayWorkpiece", 0.77, (kg) => AutoMovieArchetypeClayWorkpiece.part({ kg })],
  ["Cleaning", 0.13, (kg) => AutoMovieArchetypeCleaning.part({ kg })],
  ["Comb", 0.042, (kg) => AutoMovieArchetypeComb.part({ kg })],
  ["CompactMirror", 0.13, (kg) => AutoMovieArchetypeCompactMirror.part({ kg })],
  ["CookingPot", 1.34, (kg) => AutoMovieArchetypeCookingPot.part({ kg })],
  ["DeskTools", 0.31, (kg) => AutoMovieArchetypeDeskTools.part({ kg })],
  ["Food", 0.28, (kg) => AutoMovieArchetypeFood.part({ kg })],
  ["FoodPortion", 0.19, (kg) => AutoMovieArchetypeFoodPortion.part({ kg })],
  ["Fork", 0.067, (kg) => AutoMovieArchetypeFork.part({ kg })],
  ["FryingPan", 1.27, (kg) => AutoMovieArchetypeFryingPan.part({ kg })],
  ["HairCare", 0.148, (kg) => AutoMovieArchetypeHairCare.part({ kg })],
  ["Hammock", 1.46, (kg) => AutoMovieArchetypeHammock.part({ kg })],
  ["IroningSet", 1.23, (kg) => AutoMovieArchetypeIroningSet.part({ kg })],
  ["KitchenUtensil", 0.073, (kg) => AutoMovieArchetypeKitchenUtensil.part({ kg })],
  ["Ladle", 0.15, (kg) => AutoMovieArchetypeLadle.part({ kg })],
  ["Lighter", 0.033, (kg) => AutoMovieArchetypeLighter.part({ kg })],
  ["MakeupItem", 0.098, (kg) => AutoMovieArchetypeMakeupItem.part({ kg })],
  ["PendantLamp", 1.3, (kg) => AutoMovieArchetypePendantLamp.part({ kg })],
  ["Pillow", 0.74, (kg) => AutoMovieArchetypePillow.part({ kg })],
  ["PotteryWheel", 22, (kg) => AutoMovieArchetypePotteryWheel.part({ kg })],
  ["RitualProps", 0.93, (kg) => AutoMovieArchetypeRitualProps.part({ kg })],
  ["SculptingStand", 11.2, (kg) => AutoMovieArchetypeSculptingStand.part({ kg })],
  ["ServingTray", 0.65, (kg) => AutoMovieArchetypeServingTray.part({ kg })],
  ["Spoon", 0.039, (kg) => AutoMovieArchetypeSpoon.part({ kg })],
  ["StandingLamp", 4.32, (kg) => AutoMovieArchetypeStandingLamp.part({ kg })],
  ["TabletopSocialProps", 0.106, (kg) => AutoMovieArchetypeTabletopSocialProps.part({ kg })],
  ["Tableware", 0.68, (kg) => AutoMovieArchetypeTableware.part({ kg })],
  ["Tissue", 0.0023, (kg) => AutoMovieArchetypeTissue.part({ kg })],
  ["TissueBox", 0.227, (kg) => AutoMovieArchetypeTissueBox.part({ kg })],
  ["VacuumCleaner", 6.2, (kg) => AutoMovieArchetypeVacuumCleaner.part({ kg })],
  ["WallClock", 1.14, (kg) => AutoMovieArchetypeWallClock.part({ kg })],
];

test.each(cases)("%s carries a different mass without resizing the household", (_, kg, part) => {
  assertPartMassChange(part, kg);
});
