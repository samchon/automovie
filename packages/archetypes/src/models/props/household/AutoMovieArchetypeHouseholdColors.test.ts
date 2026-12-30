import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { AutoMovieArchetypeAshtray as Ashtray } from "./AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBlanket as Blanket } from "./AutoMovieArchetypeBlanket";
import { AutoMovieArchetypeBook as Book } from "./AutoMovieArchetypeBook";
import { AutoMovieArchetypeCandle as Candle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeChopsticks as Chopsticks } from "./AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClayWorkpiece as ClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeCleaning as Cleaning } from "./AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeComb as Comb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeCompactMirror as CompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeCookingPot as CookingPot } from "./AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeFood as Food } from "./AutoMovieArchetypeFood";
import { AutoMovieArchetypeFoodPortion as FoodPortion } from "./AutoMovieArchetypeFoodPortion";
import { AutoMovieArchetypeFork as Fork } from "./AutoMovieArchetypeFork";
import { AutoMovieArchetypeFryingPan as FryingPan } from "./AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHammock as Hammock } from "./AutoMovieArchetypeHammock";
import { AutoMovieArchetypeHandkerchief as Handkerchief } from "./AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeLadle as Ladle } from "./AutoMovieArchetypeLadle";
import { AutoMovieArchetypeLighter as Lighter } from "./AutoMovieArchetypeLighter";
import { AutoMovieArchetypePendantLamp as PendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypePillow as Pillow } from "./AutoMovieArchetypePillow";
import { AutoMovieArchetypePotteryWheel as PotteryWheel } from "./AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeSculptingStand as SculptingStand } from "./AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeServingTray as ServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeSpoon as Spoon } from "./AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeStandingLamp as StandingLamp } from "./AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTableware as Tableware } from "./AutoMovieArchetypeTableware";
import { AutoMovieArchetypeTissue as Tissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox as TissueBox } from "./AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeUmbrella as Umbrella } from "./AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeVacuumCleaner as VacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";
import { AutoMovieArchetypeWallClock as WallClock } from "./AutoMovieArchetypeWallClock";

const cases: readonly [string, (color: string) => IAutoMoviePartAssembly][] = [
  ["Ashtray", (color) => Ashtray.part({ color })],
  ["Blanket", (color) => Blanket.part({ color })],
  ["Book cover", (color) => Book.part({ colors: { cover: color } })],
  ["Candle wax", (color) => Candle.part({ colors: { wax: color } })],
  ["Chopsticks sticks", (color) => Chopsticks.part({ colors: { sticks: color } })],
  ["ClayWorkpiece", (color) => ClayWorkpiece.part({ color })],
  ["Cleaning", (color) => Cleaning.part({ color })],
  ["Comb teeth", (color) => Comb.part({ colors: { teeth: color } })],
  ["CompactMirror frame", (color) => CompactMirror.part({ kind: "handMirror", colors: { frame: color } })],
  ["CookingPot body", (color) => CookingPot.part({ colors: { body: color } })],
  ["Food apple", (color) => Food.part({ kind: "apple", colors: { apple: color } })],
  ["Food bread", (color) => Food.part({ colors: { bread: color } })],
  ["FoodPortion", (color) => FoodPortion.part({ color })],
  ["Fork tines", (color) => Fork.part({ colors: { tines: color } })],
  ["FryingPan pan", (color) => FryingPan.part({ colors: { pan: color } })],
  ["Hammock cloth", (color) => Hammock.part({ colors: { cloth: color } })],
  ["Handkerchief", (color) => Handkerchief.part({ color })],
  ["Ladle bowl", (color) => Ladle.part({ colors: { bowl: color } })],
  ["Lighter body", (color) => Lighter.part({ colors: { body: color } })],
  ["PendantLamp shade", (color) => PendantLamp.part({ colors: { shade: color } })],
  ["Pillow", (color) => Pillow.part({ color })],
  ["PotteryWheel stand", (color) => PotteryWheel.part({ colors: { stand: color } })],
  ["SculptingStand disc", (color) => SculptingStand.part({ colors: { disc: color } })],
  ["ServingTray", (color) => ServingTray.part({ color })],
  ["Spoon bowl", (color) => Spoon.part({ colors: { bowl: color } })],
  ["StandingLamp shade", (color) => StandingLamp.part({ colors: { shade: color } })],
  ["Tableware", (color) => Tableware.part({ color })],
  ["Tissue sheet", (color) => Tissue.part({ colors: { sheet: color } })],
  ["TissueBox carton", (color) => TissueBox.part({ colors: { carton: color } })],
  ["Umbrella handle", (color) => Umbrella.part({ colors: { handle: color } })],
  ["VacuumCleaner body", (color) => VacuumCleaner.part({ colors: { body: color } })],
  ["WallClock dial", (color) => WallClock.part({ colors: { dial: color } })],
];

test.each(cases)("%s carries the requested finish on the drawn parts in both detail modes", (_, part) => {
  assertPartColorChange(part);
});
