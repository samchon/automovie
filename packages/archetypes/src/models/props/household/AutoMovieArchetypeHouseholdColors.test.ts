import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBlanket } from "./AutoMovieArchetypeBlanket";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeChopsticks } from "./AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";
import { AutoMovieArchetypeFork } from "./AutoMovieArchetypeFork";
import { AutoMovieArchetypeFryingPan } from "./AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHammock } from "./AutoMovieArchetypeHammock";
import { AutoMovieArchetypeHandkerchief } from "./AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeSculptingStand } from "./AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox } from "./AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeVacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";
import { AutoMovieArchetypeWallClock } from "./AutoMovieArchetypeWallClock";

const cases: readonly [string, (color: string) => IAutoMoviePartAssembly][] = [
  ["Ashtray", (color) => AutoMovieArchetypeAshtray.part({ color })],
  ["Blanket", (color) => AutoMovieArchetypeBlanket.part({ color })],
  ["Book cover", (color) => AutoMovieArchetypeBook.part({ colors: { cover: color } })],
  ["Candle wax", (color) => AutoMovieArchetypeCandle.part({ colors: { wax: color } })],
  ["Chopsticks sticks", (color) => AutoMovieArchetypeChopsticks.part({ colors: { sticks: color } })],
  ["ClayWorkpiece", (color) => AutoMovieArchetypeClayWorkpiece.part({ color })],
  ["Cleaning", (color) => AutoMovieArchetypeCleaning.part({ color })],
  ["Comb teeth", (color) => AutoMovieArchetypeComb.part({ colors: { teeth: color } })],
  ["CompactMirror frame", (color) => AutoMovieArchetypeCompactMirror.part({ kind: "handMirror", colors: { frame: color } })],
  ["CookingPot body", (color) => AutoMovieArchetypeCookingPot.part({ colors: { body: color } })],
  ["Food apple", (color) => AutoMovieArchetypeFood.part({ kind: "apple", colors: { apple: color } })],
  ["Food bread", (color) => AutoMovieArchetypeFood.part({ colors: { bread: color } })],
  ["FoodPortion", (color) => AutoMovieArchetypeFoodPortion.part({ color })],
  ["Fork tines", (color) => AutoMovieArchetypeFork.part({ colors: { tines: color } })],
  ["FryingPan pan", (color) => AutoMovieArchetypeFryingPan.part({ colors: { pan: color } })],
  ["Hammock cloth", (color) => AutoMovieArchetypeHammock.part({ colors: { cloth: color } })],
  ["Handkerchief", (color) => AutoMovieArchetypeHandkerchief.part({ color })],
  ["Ladle bowl", (color) => AutoMovieArchetypeLadle.part({ colors: { bowl: color } })],
  ["Lighter body", (color) => AutoMovieArchetypeLighter.part({ colors: { body: color } })],
  ["PendantLamp shade", (color) => AutoMovieArchetypePendantLamp.part({ colors: { shade: color } })],
  ["Pillow", (color) => AutoMovieArchetypePillow.part({ color })],
  ["PotteryWheel stand", (color) => AutoMovieArchetypePotteryWheel.part({ colors: { stand: color } })],
  ["SculptingStand disc", (color) => AutoMovieArchetypeSculptingStand.part({ colors: { disc: color } })],
  ["ServingTray", (color) => AutoMovieArchetypeServingTray.part({ color })],
  ["Spoon bowl", (color) => AutoMovieArchetypeSpoon.part({ colors: { bowl: color } })],
  ["StandingLamp shade", (color) => AutoMovieArchetypeStandingLamp.part({ colors: { shade: color } })],
  ["Tableware", (color) => AutoMovieArchetypeTableware.part({ color })],
  ["Tissue sheet", (color) => AutoMovieArchetypeTissue.part({ colors: { sheet: color } })],
  ["TissueBox carton", (color) => AutoMovieArchetypeTissueBox.part({ colors: { carton: color } })],
  ["Umbrella handle", (color) => AutoMovieArchetypeUmbrella.part({ colors: { handle: color } })],
  ["VacuumCleaner body", (color) => AutoMovieArchetypeVacuumCleaner.part({ colors: { body: color } })],
  ["WallClock dial", (color) => AutoMovieArchetypeWallClock.part({ colors: { dial: color } })],
];

test.each(cases)("%s carries the requested finish on the drawn parts in both detail modes", (_, part) => {
  assertPartColorChange(part);
});
