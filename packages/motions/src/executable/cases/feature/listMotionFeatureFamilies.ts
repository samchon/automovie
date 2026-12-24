import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeatureFamily } from "./IMotionFeatureFamily";
import { buildingTopicFeatures } from "./topics/buildingTopicFeatures";
import { devicesTopicFeatures } from "./topics/devicesTopicFeatures";
import { faceTopicFeatures } from "./topics/faceTopicFeatures";
import { gestureTopicFeatures } from "./topics/gestureTopicFeatures";
import { householdTopicFeatures } from "./topics/householdTopicFeatures";
import { socialTopicFeatures } from "./topics/socialTopicFeatures";
import { workTopicFeatures } from "./topics/workTopicFeatures";
import { wornTopicFeatures } from "./topics/wornTopicFeatures";

export namespace listMotionFeatureFamilies {
  /** The inputs of the families that hold none of their own. A case without its input fails by name. */
  export interface IStaging {
    terrain?: Parameters<typeof import("./terrainFeatures").terrainFeatures>[0];
    helmet?: Parameters<typeof import("./helmetFeatures").helmetFeatures>[0];
    dress?: Parameters<typeof import("./dressFeatures").dressFeatures>[0];
    writing?: Parameters<typeof import("./writingFeatures").writingFeatures>[0];
    ride?: Parameters<typeof import("./rideFeatures").rideFeatures>[0];
    floor?: Parameters<typeof import("./floorFeatures").floorFeatures>[0];
    gymnastics?: Parameters<typeof import("./gymnasticsFeatures").gymnasticsFeatures>[0];
    sportField?: Parameters<typeof import("./sportFieldFeatures").sportFieldFeatures>[0];
    sport?: Parameters<typeof import("./sportFeatures").sportFeatures>[0];
    household?: Parameters<typeof import("./householdFeatures").householdFeatures>[0];
    locomotion?: Parameters<typeof import("./locomotionFeatures").locomotionFeatures>[0];
    machine?: Parameters<typeof import("./conditioningMachineFeatures").conditioningMachineFeatures>[0];
    exercise?: Parameters<typeof import("./exerciseFeatures").exerciseFeatures>[0];
    gait?: Parameters<typeof import("./gaitFeatures").gaitFeatures>[0];
  }
}

/**
 * List families in report order and retain both import and declaration
 * failures. A family that states its own inputs is listed by the file of its
 * subject in `topics`.
 */
export async function listMotionFeatureFamilies(stage: listMotionFeatureFamilies.IStaging = {}): Promise<readonly IMotionFeatureFamily[]> {
  const families: IMotionFeatureFamily[] = [];
  for (const [family, list] of FAMILIES) {
    try {
      families.push({ family, cases: await list(stage) });
    } catch (error) {
      families.push({
        family,
        cases: [],
        failure: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }
  return families;
}

type Family = readonly [string, (stage: listMotionFeatureFamilies.IStaging) => Promise<readonly IMotionFeatureCase[]>];

const FAMILIES: readonly Family[] = [
  ...buildingTopicFeatures,
  ...devicesTopicFeatures,
  ...faceTopicFeatures,
  ...gestureTopicFeatures,
  ...householdTopicFeatures,
  ...socialTopicFeatures,
  ...workTopicFeatures,
  ...wornTopicFeatures,
  ["aerial", async () => (await import("./aerialFeatures")).aerialFeatures()],
  ["bar", async () => (await import("./barFeatures")).barFeatures()],
  ["barbell", async () => (await import("./barbellFeatures")).barbellFeatures()],
  ["benchSet", async () => (await import("./benchSetFeatures")).benchSetFeatures()],
  ["machineSet", async () => (await import("./machineSetFeatures")).machineSetFeatures()],
  ["loaded", async () => (await import("./loadedFeatures")).loadedFeatures()],
  ["hang", async () => (await import("./hangFeatures")).hangFeatures()],
  ["oneLeg", async () => (await import("./oneLegFeatures")).oneLegFeatures()],
  ["plyometric", async () => (await import("./plyometricFeatures")).plyometricFeatures()],
  ["trunkHold", async () => (await import("./trunkHoldFeatures")).trunkHoldFeatures()],
  ["climb", async () => (await import("./climbFeatures")).climbFeatures()],
  ["drill", async () => (await import("./drillFeatures")).drillFeatures()],
  ["gaze", async () => (await import("./gazeFeatures")).gazeFeatures()],
  ["juggling", async () => (await import("./jugglingFeatures")).jugglingFeatures()],
  ["everyday", async () => (await import("./everydayFeatures")).everydayFeatures()],
  ["floorStretch", async () => (await import("./floorStretchFeatures")).floorStretchFeatures()],
  ["conditioning", async () => (await import("./conditioningFeatures")).conditioningFeatures()],
  ["manner", async () => (await import("./mannerFeatures")).mannerFeatures()],
  ["apparatus", async () => (await import("./apparatusFeatures")).apparatusFeatures()],
  ["expressive", async () => (await import("./expressiveFeatures")).expressiveFeatures()],
  ["affordance", async () => (await import("./affordanceFeatures")).affordanceFeatures()],
  ["archery", async () => (await import("./archeryFeatures")).archeryFeatures()],
  ["cannon", async () => (await import("./cannonFeatures")).cannonFeatures()],
  ["crossbow", async () => (await import("./crossbowFeatures")).crossbowFeatures()],
  ["firearm", async () => (await import("./firearmFeatures")).firearmFeatures()],
  ["rifle", async () => (await import("./rifleFeatures")).rifleFeatures()],
  ["court", async () => (await import("./courtFeatures")).courtFeatures()],
  ["catch", async () => (await import("./catchFeatures")).catchFeatures()],
  ["release", async () => (await import("./releaseFeatures")).releaseFeatures()],
  ["sport", async (stage) => (await import("./sportFeatures")).sportFeatures(stage.sport)],
  ["martialArt", async () => (await import("./martialArtFeatures")).martialArtFeatures()],
  ["stageFight", async () => (await import("./stageFightFeatures")).stageFightFeatures()],
  ["throw", async () => (await import("./throwFeatures")).throwFeatures()],
  ["carrier", async () => (await import("./carrierFeatures")).carrierFeatures()],
  ["carrying", async () => (await import("./carryingFeatures")).carryingFeatures()],
  ["exchange", async () => (await import("./exchangeFeatures")).exchangeFeatures()],
  ["exercise", async (stage) => (await import("./exerciseFeatures")).exerciseFeatures(stage.exercise)],
  ["floor", async (stage) => (await import("./floorFeatures")).floorFeatures(stage.floor)],
  ["gymnastics", async (stage) => (await import("./gymnasticsFeatures")).gymnasticsFeatures(stage.gymnastics)],
  ["tumbling", async () => (await import("./tumblingFeatures")).tumblingFeatures()],
  ["mat", async () => (await import("./matFeatures")).matFeatures()],
  ["stretch", async () => (await import("./stretchFeatures")).stretchFeatures()],
  ["swim", async () => (await import("./swimFeatures")).swimFeatures()],
  ["crouch", async () => (await import("./crouchFeatures")).crouchFeatures()],
  ["dress", async (stage) => (await import("./dressFeatures")).dressFeatures(stage.dress)],
  ["gesture", async () => (await import("./gestureFeatures")).gestureFeatures()],
  ["reaction", async () => (await import("./reactionFeatures")).reactionFeatures()],
  ["group", async () => (await import("./groupFeatures")).groupFeatures()],
  ["gait", async (stage) => (await import("./gaitFeatures")).gaitFeatures(stage.gait)],
  ["jump", async () => (await import("./jumpFeatures")).jumpFeatures()],
  ["locomotion", async (stage) => (await import("./locomotionFeatures")).locomotionFeatures(stage.locomotion)],
  ["terrain", async (stage) => (await import("./terrainFeatures")).terrainFeatures(stage.terrain)],
  ["tool", async () => (await import("./toolFeatures")).toolFeatures()],
  ["custody", async () => (await import("./custodyFeatures")).custodyFeatures()],
  ["reach", async () => (await import("./reachFeatures")).reachFeatures()],
  ["touch", async () => (await import("./touchFeatures")).touchFeatures()],
  ["social", async () => (await import("./socialFeatures")).socialFeatures()],
  ["handling", async () => (await import("./handlingFeatures")).handlingFeatures()],
  ["pour", async () => (await import("./pourFeatures")).pourFeatures()],
  ["utensil", async () => (await import("./utensilFeatures")).utensilFeatures()],
  ["strike", async () => (await import("./strikeFeatures")).strikeFeatures()],
  ["lead", async () => (await import("./leadFeatures")).leadFeatures()],
  ["grappling", async () => (await import("./grapplingFeatures")).grapplingFeatures()],
  ["armWrestle", async () => (await import("./armWrestleFeatures")).armWrestleFeatures()],
  ["finger", async () => (await import("./fingerFeatures")).fingerFeatures()],
  ["reachArm", async () => (await import("./reachArmFeatures")).reachArmFeatures()],
  ["blade", async () => (await import("./bladeFeatures")).bladeFeatures()],
  ["weapon", async () => (await import("./weaponFeatures")).weaponFeatures()],
  ["dart", async () => (await import("./dartFeatures")).dartFeatures()],
  ["household", async (stage) => (await import("./householdFeatures")).householdFeatures(stage.household)],
  ["faceRest", async () => (await import("./faceRestFeatures")).faceRestFeatures()],
  ["assistive", async () => (await import("./assistiveFeatures")).assistiveFeatures()],
  ["cabin", async () => (await import("./cabinFeatures")).cabinFeatures()],
  ["filmCrew", async () => (await import("./filmCrewFeatures")).filmCrewFeatures()],
  ["game", async () => (await import("./gameFeatures")).gameFeatures()],
  ["craft", async () => (await import("./craftFeatures")).craftFeatures()],
  ["transit", async () => (await import("./transitFeatures")).transitFeatures()],
  ["play", async () => (await import("./playFeatures")).playFeatures()],
  ["surface", async () => (await import("./surfaceFeatures")).surfaceFeatures()],
  ["music", async () => (await import("./musicFeatures")).musicFeatures()],
  ["bench", async () => (await import("./benchFeatures")).benchFeatures()],
  ["scene", async () => (await import("./sceneFeatures")).sceneFeatures()],
  ["helmet", async (stage) => (await import("./helmetFeatures")).helmetFeatures(stage.helmet)],
  ["medal", async () => (await import("./medalFeatures")).medalFeatures()],
  ["floor", async () => (await import("./floorStationFeatures")).floorStationFeatures()],
  ["lineWalk", async () => (await import("./lineWalkFeatures")).lineWalkFeatures()],
  ["fasten", async () => (await import("./fastenFeatures")).fastenFeatures()],
  ["ring", async () => (await import("./ringFeatures")).ringFeatures()],
  ["propCue", async () => (await import("./propCueFeatures")).propCueFeatures()],
  ["violin", async () => (await import("./violinFeatures")).violinFeatures()],
  ["percussion", async () => (await import("./percussionFeatures")).percussionFeatures()],
  ["machine", async (stage) => (await import("./conditioningMachineFeatures")).conditioningMachineFeatures(stage.machine)],
  ["animalCare", async () => (await import("./animalCareFeatures")).animalCareFeatures()],
  ["dogPartner", async () => (await import("./dogPartnerFeatures")).dogPartnerFeatures()],
  ["sportStance", async () => (await import("./sportStanceFeatures")).sportStanceFeatures()],
  ["sportStrike", async () => (await import("./sportStrikeFeatures")).sportStrikeFeatures()],
  ["struckBall", async () => (await import("./struckBallFeatures")).struckBallFeatures()],
  ["teamBall", async () => (await import("./teamBallFeatures")).teamBallFeatures()],
  ["selectiveSetDown", async () => (await import("./selectiveSetDownFeatures")).selectiveSetDownFeatures()],
  ["bring", async () => (await import("./bringFeatures")).bringFeatures()],
  ["sportField", async (stage) => (await import("./sportFieldFeatures")).sportFieldFeatures(stage.sportField)],
  ["writing", async (stage) => (await import("./writingFeatures")).writingFeatures(stage.writing)],
  ["jacket", async () => (await import("./jacketFeatures")).jacketFeatures()],
  ["ride", async (stage) => (await import("./rideFeatures")).rideFeatures(stage.ride)],
  ["relay", async () => (await import("./relayFeatures")).relayFeatures()],
  ["carrierTake", async () => (await import("./carrierTakeFeatures")).carrierTakeFeatures()],
  ["golf", async () => (await import("./golfFeatures")).golfFeatures()],
  ["workHeld", async () => (await import("./workHeldFeatures")).workHeldFeatures()],
  ["ensemble", async () => (await import("./ensembleFeatures")).ensembleFeatures()],
  ["dance", async () => (await import("./danceFeatures")).danceFeatures()],
  ["showcase", async () => (await import("./showcaseFeatures")).showcaseFeatures()],
  ["weather", async () => (await import("./weatherFeatures")).weatherFeatures()],
  ["hazard", async () => (await import("./hazardFeatures")).hazardFeatures()],
];
