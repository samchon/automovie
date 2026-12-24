import { accessFixtures } from "./accessFixtures";
import { ageStateFixtures } from "./ageStateFixtures";
import { animalCareFixtures } from "./animalCareFixtures";
import { coSpeechFixtures } from "./coSpeechFixtures";
import { craftFixtures } from "./craftFixtures";
import { danceFixtures } from "./danceFixtures";
import { diningFixtures } from "./diningFixtures";
import { emoteFixtures } from "./emoteFixtures";
import { ensembleFixtures } from "./ensembleFixtures";
import { exerciseFixtures } from "./exerciseFixtures";
import { faceFixtures } from "./faceFixtures";
import { assistiveFixtures } from "./assistiveFixtures";
import { carFixtures } from "./carFixtures";
import { filmCrewFixtures } from "./filmCrewFixtures";
import { gaitFixtures } from "./gaitFixtures";
import { gameFixtures } from "./gameFixtures";
import { gestureFixtures } from "./gestureFixtures";
import { habitFixtures } from "./habitFixtures";
import { hazardFixtures } from "./hazardFixtures";
import { houseworkFixtures } from "./houseworkFixtures";
import { idleFixtures } from "./idleFixtures";
import { kitchenFixtures } from "./kitchenFixtures";
import { logisticsFixtures } from "./logisticsFixtures";
import { officeFixtures } from "./officeFixtures";
import { outdoorFixtures } from "./outdoorFixtures";
import { ritualFixtures } from "./ritualFixtures";
import { serviceFixtures } from "./serviceFixtures";
import { showcaseFixtures } from "./showcaseFixtures";
import { techFixtures } from "./techFixtures";
import { transitFixtures } from "./transitFixtures";
import { wardrobeFixtures } from "./wardrobeFixtures";
import { weatherFixtures } from "./weatherFixtures";
import type { MotionFixture } from "./MotionFixture";

/**
 * Every fixture by an id of its own: the name of its action, and for a further staging of
 * the same action its number behind it, as `adjustHat#2`.
 */
export function motionFixtures(): ReadonlyMap<string, MotionFixture> {
  const fixtures: Map<string, MotionFixture> = new Map();
  const count: Map<string, number> = new Map();
  for (const fixture of [
    ...accessFixtures(),
    ...ageStateFixtures(),
    ...animalCareFixtures(),
    ...coSpeechFixtures(),
    ...craftFixtures(),
    ...danceFixtures(),
    ...diningFixtures(),
    ...emoteFixtures(),
    ...ensembleFixtures(),
    ...exerciseFixtures(),
    ...faceFixtures(),
    ...assistiveFixtures(),
    ...carFixtures(),
    ...filmCrewFixtures(),
    ...gaitFixtures(),
    ...gameFixtures(),
    ...gestureFixtures(),
    ...habitFixtures(),
    ...hazardFixtures(),
    ...houseworkFixtures(),
    ...idleFixtures(),
    ...kitchenFixtures(),
    ...logisticsFixtures(),
    ...officeFixtures(),
    ...outdoorFixtures(),
    ...ritualFixtures(),
    ...serviceFixtures(),
    ...showcaseFixtures(),
    ...techFixtures(),
    ...transitFixtures(),
    ...wardrobeFixtures(),
    ...weatherFixtures(),
  ]) {
    const number: number = (count.get(fixture.name) ?? 0) + 1;
    count.set(fixture.name, number);
    fixtures.set(number === 1 ? fixture.name : `${fixture.name}#${number}`, fixture);
  }
  return fixtures;
}
