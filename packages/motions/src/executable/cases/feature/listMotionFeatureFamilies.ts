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
  /** Independent staging for cases whose inputs are supplied by the caller. */
  export interface IStaging {
    utensil?: Parameters<typeof import("./utensilFeatures").utensilFeatures>[0];
    archery?: Parameters<typeof import("./archeryFeatures").archeryFeatures>[0];
    crossbow?: Parameters<typeof import("./crossbowFeatures").crossbowFeatures>[0];
    firearm?: Parameters<typeof import("./firearmFeatures").firearmFeatures>[0];
    rifle?: Parameters<typeof import("./rifleFeatures").rifleFeatures>[0];
    dart?: Parameters<typeof import("./dartFeatures").dartFeatures>[0];
    music?: Parameters<typeof import("./musicFeatures").musicFeatures>[0];
    percussion?: Parameters<typeof import("./percussionFeatures").percussionFeatures>[0];
    violin?: Parameters<typeof import("./violinFeatures").violinFeatures>[0];
    carrying?: Parameters<typeof import("./carryingFeatures").carryingFeatures>[0];
    climb?: Parameters<typeof import("./climbFeatures").climbFeatures>[0];
    custody?: Parameters<typeof import("./custodyFeatures").custodyFeatures>[0];
    exchange?: Parameters<typeof import("./exchangeFeatures").exchangeFeatures>[0];
    grappling?: Parameters<typeof import("./grapplingFeatures").grapplingFeatures>[0];
    pour?: Parameters<typeof import("./pourFeatures").pourFeatures>[0];
    propCue?: Parameters<typeof import("./propCueFeatures").propCueFeatures>[0];
    ring?: Parameters<typeof import("./ringFeatures").ringFeatures>[0];
    scene?: Parameters<typeof import("./sceneFeatures").sceneFeatures>[0];
    selectiveSetDown?: Parameters<typeof import("./selectiveSetDownFeatures").selectiveSetDownFeatures>[0];
    terrain?: Parameters<typeof import("./terrainFeatures").terrainFeatures>[0];
    tool?: Parameters<typeof import("./toolFeatures").toolFeatures>[0];
    medal?: Parameters<typeof import("./medalFeatures").medalFeatures>[0];
    bench?: Parameters<typeof import("./benchFeatures").benchFeatures>[0];
    apparatus?: Parameters<typeof import("./apparatusFeatures").apparatusFeatures>[0];
    bar?: Parameters<typeof import("./barFeatures").barFeatures>[0];
    fasten?: Parameters<typeof import("./fastenFeatures").fastenFeatures>[0];
    jacket?: Parameters<typeof import("./jacketFeatures").jacketFeatures>[0];
    helmet?: Parameters<typeof import("./helmetFeatures").helmetFeatures>[0];
    dress?: Parameters<typeof import("./dressFeatures").dressFeatures>[0];
    writing?: Parameters<typeof import("./writingFeatures").writingFeatures>[0];
    ride?: Parameters<typeof import("./rideFeatures").rideFeatures>[0];
    juggling?: Parameters<typeof import("./jugglingFeatures").jugglingFeatures>[0];
    floor?: Parameters<typeof import("./floorFeatures").floorFeatures>[0];
    stageFight?: Parameters<typeof import("./stageFightFeatures").stageFightFeatures>[0];
    bring?: Parameters<typeof import("./bringFeatures").bringFeatures>[0];
    carrierTake?: Parameters<typeof import("./carrierTakeFeatures").carrierTakeFeatures>[0];
    manner?: Parameters<typeof import("./mannerFeatures").mannerFeatures>[0];
    faceRest?: Parameters<typeof import("./faceRestFeatures").faceRestFeatures>[0];
    finger?: Parameters<typeof import("./fingerFeatures").fingerFeatures>[0];
    jump?: Parameters<typeof import("./jumpFeatures").jumpFeatures>[0];
    gymnastics?: Parameters<typeof import("./gymnasticsFeatures").gymnasticsFeatures>[0];
    mat?: Parameters<typeof import("./matFeatures").matFeatures>[0];
    sportField?: Parameters<typeof import("./sportFieldFeatures").sportFieldFeatures>[0];
    sport?: Parameters<typeof import("./sportFeatures").sportFeatures>[0];
    household?: Parameters<typeof import("./householdFeatures").householdFeatures>[0];
    locomotion?: Parameters<typeof import("./locomotionFeatures").locomotionFeatures>[0];
    machine?: Parameters<typeof import("./conditioningMachineFeatures").conditioningMachineFeatures>[0];
    catch?: Parameters<typeof import("./catchFeatures").catchFeatures>[0];
    throw?: Parameters<typeof import("./throwFeatures").throwFeatures>[0];
    court?: Parameters<typeof import("./courtFeatures").courtFeatures>[0];
    exercise?: Parameters<typeof import("./exerciseFeatures").exerciseFeatures>[0];
    reaction?: Parameters<typeof import("./reactionFeatures").reactionFeatures>[0];
    affordance?: Parameters<typeof import("./affordanceFeatures").affordanceFeatures>[0];
    armWrestle?: Parameters<typeof import("./armWrestleFeatures").armWrestleFeatures>[0];
    carrier?: Parameters<typeof import("./carrierFeatures").carrierFeatures>[0];
    crouch?: Parameters<typeof import("./crouchFeatures").crouchFeatures>[0];
    dogPartner?: Parameters<typeof import("./dogPartnerFeatures").dogPartnerFeatures>[0];
    floorStretch?: Parameters<typeof import("./floorStretchFeatures").floorStretchFeatures>[0];
    gait?: Parameters<typeof import("./gaitFeatures").gaitFeatures>[0];
    gaze?: Parameters<typeof import("./gazeFeatures").gazeFeatures>[0];
    golf?: Parameters<typeof import("./golfFeatures").golfFeatures>[0];
    group?: Parameters<typeof import("./groupFeatures").groupFeatures>[0];
    handling?: Parameters<typeof import("./handlingFeatures").handlingFeatures>[0];
    play?: Parameters<typeof import("./playFeatures").playFeatures>[0];
    reach?: Parameters<typeof import("./reachFeatures").reachFeatures>[0];
    reachArm?: Parameters<typeof import("./reachArmFeatures").reachArmFeatures>[0];
    relay?: Parameters<typeof import("./relayFeatures").relayFeatures>[0];
    release?: Parameters<typeof import("./releaseFeatures").releaseFeatures>[0];
    social?: Parameters<typeof import("./socialFeatures").socialFeatures>[0];
    surface?: Parameters<typeof import("./surfaceFeatures").surfaceFeatures>[0];
    touch?: Parameters<typeof import("./touchFeatures").touchFeatures>[0];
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
  ["bar", async (stage) => (await import("./barFeatures")).barFeatures(stage.bar)],
  ["barbell", async () => (await import("./barbellFeatures")).barbellFeatures()],
  ["benchSet", async () => (await import("./benchSetFeatures")).benchSetFeatures()],
  ["machineSet", async () => (await import("./machineSetFeatures")).machineSetFeatures()],
  ["loaded", async () => (await import("./loadedFeatures")).loadedFeatures()],
  ["hang", async () => (await import("./hangFeatures")).hangFeatures()],
  ["oneLeg", async () => (await import("./oneLegFeatures")).oneLegFeatures()],
  ["plyometric", async () => (await import("./plyometricFeatures")).plyometricFeatures()],
  ["trunkHold", async () => (await import("./trunkHoldFeatures")).trunkHoldFeatures()],
  ["climb", async (stage) => (await import("./climbFeatures")).climbFeatures(stage.climb)],
  ["drill", async () => (await import("./drillFeatures")).drillFeatures()],
  ["gaze", async (stage) => (await import("./gazeFeatures")).gazeFeatures(stage.gaze)],
  ["juggling", async (stage) => (await import("./jugglingFeatures")).jugglingFeatures(stage.juggling)],
  ["everyday", async () => (await import("./everydayFeatures")).everydayFeatures()],
  ["floorStretch", async (stage) => (await import("./floorStretchFeatures")).floorStretchFeatures(stage.floorStretch)],
  ["conditioning", async () => (await import("./conditioningFeatures")).conditioningFeatures()],
  ["manner", async (stage) => (await import("./mannerFeatures")).mannerFeatures(stage.manner)],
  ["apparatus", async (stage) => (await import("./apparatusFeatures")).apparatusFeatures(stage.apparatus)],
  ["expressive", async () => (await import("./expressiveFeatures")).expressiveFeatures()],
  ["affordance", async (stage) => (await import("./affordanceFeatures")).affordanceFeatures(stage.affordance)],
  ["archery", async (stage) => (await import("./archeryFeatures")).archeryFeatures(stage.archery)],
  ["crossbow", async (stage) => (await import("./crossbowFeatures")).crossbowFeatures(stage.crossbow)],
  ["firearm", async (stage) => (await import("./firearmFeatures")).firearmFeatures(stage.firearm)],
  ["rifle", async (stage) => (await import("./rifleFeatures")).rifleFeatures(stage.rifle)],
  ["court", async (stage) => (await import("./courtFeatures")).courtFeatures(stage.court)],
  ["catch", async (stage) => (await import("./catchFeatures")).catchFeatures(stage.catch)],
  ["release", async (stage) => (await import("./releaseFeatures")).releaseFeatures(stage.release)],
  ["sport", async (stage) => (await import("./sportFeatures")).sportFeatures(stage.sport)],
  ["martialArt", async () => (await import("./martialArtFeatures")).martialArtFeatures()],
  ["stageFight", async (stage) => (await import("./stageFightFeatures")).stageFightFeatures(stage.stageFight)],
  ["throw", async (stage) => (await import("./throwFeatures")).throwFeatures(stage.throw)],
  ["carrier", async (stage) => (await import("./carrierFeatures")).carrierFeatures(stage.carrier)],
  ["carrying", async (stage) => (await import("./carryingFeatures")).carryingFeatures(stage.carrying)],
  ["exchange", async (stage) => (await import("./exchangeFeatures")).exchangeFeatures(stage.exchange)],
  ["exercise", async (stage) => (await import("./exerciseFeatures")).exerciseFeatures(stage.exercise)],
  ["floor", async (stage) => (await import("./floorFeatures")).floorFeatures(stage.floor)],
  ["gymnastics", async (stage) => (await import("./gymnasticsFeatures")).gymnasticsFeatures(stage.gymnastics)],
  ["mat", async (stage) => (await import("./matFeatures")).matFeatures(stage.mat)],
  ["stretch", async () => (await import("./stretchFeatures")).stretchFeatures()],
  ["swim", async () => (await import("./swimFeatures")).swimFeatures()],
  ["crouch", async (stage) => (await import("./crouchFeatures")).crouchFeatures(stage.crouch)],
  ["dress", async (stage) => (await import("./dressFeatures")).dressFeatures(stage.dress)],
  ["gesture", async () => (await import("./gestureFeatures")).gestureFeatures()],
  ["reaction", async (stage) => (await import("./reactionFeatures")).reactionFeatures(stage.reaction)],
  ["group", async (stage) => (await import("./groupFeatures")).groupFeatures(stage.group)],
  ["gait", async (stage) => (await import("./gaitFeatures")).gaitFeatures(stage.gait)],
  ["jump", async (stage) => (await import("./jumpFeatures")).jumpFeatures(stage.jump)],
  ["locomotion", async (stage) => (await import("./locomotionFeatures")).locomotionFeatures(stage.locomotion)],
  ["terrain", async (stage) => (await import("./terrainFeatures")).terrainFeatures(stage.terrain)],
  ["tool", async (stage) => (await import("./toolFeatures")).toolFeatures(stage.tool)],
  ["custody", async (stage) => (await import("./custodyFeatures")).custodyFeatures(stage.custody)],
  ["reach", async (stage) => (await import("./reachFeatures")).reachFeatures(stage.reach)],
  ["touch", async (stage) => (await import("./touchFeatures")).touchFeatures(stage.touch)],
  ["social", async (stage) => (await import("./socialFeatures")).socialFeatures(stage.social)],
  ["handling", async (stage) => (await import("./handlingFeatures")).handlingFeatures(stage.handling)],
  ["pour", async (stage) => (await import("./pourFeatures")).pourFeatures(stage.pour)],
  ["utensil", async (stage) => (await import("./utensilFeatures")).utensilFeatures(stage.utensil)],
  ["strike", async () => (await import("./strikeFeatures")).strikeFeatures()],
  ["lead", async () => (await import("./leadFeatures")).leadFeatures()],
  ["grappling", async (stage) => (await import("./grapplingFeatures")).grapplingFeatures(stage.grappling)],
  ["armWrestle", async (stage) => (await import("./armWrestleFeatures")).armWrestleFeatures(stage.armWrestle)],
  ["finger", async (stage) => (await import("./fingerFeatures")).fingerFeatures(stage.finger)],
  ["reachArm", async (stage) => (await import("./reachArmFeatures")).reachArmFeatures(stage.reachArm)],
  ["blade", async () => (await import("./bladeFeatures")).bladeFeatures()],
  ["weapon", async () => (await import("./weaponFeatures")).weaponFeatures()],
  ["dart", async (stage) => (await import("./dartFeatures")).dartFeatures(stage.dart)],
  ["household", async (stage) => (await import("./householdFeatures")).householdFeatures(stage.household)],
  ["faceRest", async (stage) => (await import("./faceRestFeatures")).faceRestFeatures(stage.faceRest)],
  ["assistive", async () => (await import("./assistiveFeatures")).assistiveFeatures()],
  ["cabin", async () => (await import("./cabinFeatures")).cabinFeatures()],
  ["filmCrew", async () => (await import("./filmCrewFeatures")).filmCrewFeatures()],
  ["game", async () => (await import("./gameFeatures")).gameFeatures()],
  ["craft", async () => (await import("./craftFeatures")).craftFeatures()],
  ["transit", async () => (await import("./transitFeatures")).transitFeatures()],
  ["play", async (stage) => (await import("./playFeatures")).playFeatures(stage.play)],
  ["surface", async (stage) => (await import("./surfaceFeatures")).surfaceFeatures(stage.surface)],
  ["music", async (stage) => (await import("./musicFeatures")).musicFeatures(stage.music)],
  ["bench", async (stage) => (await import("./benchFeatures")).benchFeatures(stage.bench)],
  ["scene", async (stage) => (await import("./sceneFeatures")).sceneFeatures(stage.scene)],
  ["helmet", async (stage) => (await import("./helmetFeatures")).helmetFeatures(stage.helmet)],
  ["medal", async (stage) => (await import("./medalFeatures")).medalFeatures(stage.medal)],
  ["floor", async () => (await import("./floorStationFeatures")).floorStationFeatures()],
  ["lineWalk", async () => (await import("./lineWalkFeatures")).lineWalkFeatures()],
  ["fasten", async (stage) => (await import("./fastenFeatures")).fastenFeatures(stage.fasten)],
  ["ring", async (stage) => (await import("./ringFeatures")).ringFeatures(stage.ring)],
  ["propCue", async (stage) => (await import("./propCueFeatures")).propCueFeatures(stage.propCue)],
  ["violin", async (stage) => (await import("./violinFeatures")).violinFeatures(stage.violin)],
  ["percussion", async (stage) => (await import("./percussionFeatures")).percussionFeatures(stage.percussion)],
  ["machine", async (stage) => (await import("./conditioningMachineFeatures")).conditioningMachineFeatures(stage.machine)],
  ["animalCare", async () => (await import("./animalCareFeatures")).animalCareFeatures()],
  ["dogPartner", async (stage) => (await import("./dogPartnerFeatures")).dogPartnerFeatures(stage.dogPartner)],
  ["sportStance", async () => (await import("./sportStanceFeatures")).sportStanceFeatures()],
  ["sportStrike", async () => (await import("./sportStrikeFeatures")).sportStrikeFeatures()],
  ["struckBall", async () => (await import("./struckBallFeatures")).struckBallFeatures()],
  ["teamBall", async () => (await import("./teamBallFeatures")).teamBallFeatures()],
  ["selectiveSetDown", async (stage) => (await import("./selectiveSetDownFeatures")).selectiveSetDownFeatures(stage.selectiveSetDown)],
  ["bring", async (stage) => (await import("./bringFeatures")).bringFeatures(stage.bring)],
  ["sportField", async (stage) => (await import("./sportFieldFeatures")).sportFieldFeatures(stage.sportField)],
  ["writing", async (stage) => (await import("./writingFeatures")).writingFeatures(stage.writing)],
  ["jacket", async (stage) => (await import("./jacketFeatures")).jacketFeatures(stage.jacket)],
  ["ride", async (stage) => (await import("./rideFeatures")).rideFeatures(stage.ride)],
  ["relay", async (stage) => (await import("./relayFeatures")).relayFeatures(stage.relay)],
  ["carrierTake", async (stage) => (await import("./carrierTakeFeatures")).carrierTakeFeatures(stage.carrierTake)],
  ["golf", async (stage) => (await import("./golfFeatures")).golfFeatures(stage.golf)],
  ["workHeld", async () => (await import("./workHeldFeatures")).workHeldFeatures()],
  ["ensemble", async () => (await import("./ensembleFeatures")).ensembleFeatures()],
  ["dance", async () => (await import("./danceFeatures")).danceFeatures()],
  ["showcase", async () => (await import("./showcaseFeatures")).showcaseFeatures()],
  ["weather", async () => (await import("./weatherFeatures")).weatherFeatures()],
  ["hazard", async () => (await import("./hazardFeatures")).hazardFeatures()],
];
