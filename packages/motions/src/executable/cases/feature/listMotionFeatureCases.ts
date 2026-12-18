import { aerialFeatures } from "./aerialFeatures";
import { apparatusFeatures } from "./apparatusFeatures";
import { affordanceFeatures } from "./affordanceFeatures";
import { archeryFeatures } from "./archeryFeatures";
import { barFeatures } from "./barFeatures";
import { climbFeatures } from "./climbFeatures";
import { expressiveFeatures } from "./expressiveFeatures";
import { drillFeatures } from "./drillFeatures";
import { gazeFeatures } from "./gazeFeatures";
import { armWrestleFeatures } from "./armWrestleFeatures";
import { grapplingFeatures } from "./grapplingFeatures";
import { everydayFeatures } from "./everydayFeatures";
import { floorStretchFeatures } from "./floorStretchFeatures";
import { conditioningFeatures } from "./conditioningFeatures";
import { mannerFeatures } from "./mannerFeatures";
import { jugglingFeatures } from "./jugglingFeatures";
import { courtFeatures } from "./courtFeatures";
import { catchFeatures } from "./catchFeatures";
import { releaseFeatures } from "./releaseFeatures";
import { sportFeatures } from "./sportFeatures";
import { crossbowFeatures } from "./crossbowFeatures";
import { martialArtFeatures } from "./martialArtFeatures";
import { rifleFeatures } from "./rifleFeatures";
import { stageFightFeatures } from "./stageFightFeatures";
import { throwFeatures } from "./throwFeatures";
import { carrierFeatures } from "./carrierFeatures";
import { carryingFeatures } from "./carryingFeatures";
import { crouchFeatures } from "./crouchFeatures";
import { dressFeatures } from "./dressFeatures";
import { exchangeFeatures } from "./exchangeFeatures";
import { exerciseFeatures } from "./exerciseFeatures";
import { floorFeatures } from "./floorFeatures";
import { gymnasticsFeatures } from "./gymnasticsFeatures";
import { matFeatures } from "./matFeatures";
import { stretchFeatures } from "./stretchFeatures";
import { swimFeatures } from "./swimFeatures";
import { groupFeatures } from "./groupFeatures";
import { gestureFeatures } from "./gestureFeatures";
import { reactionFeatures } from "./reactionFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { gaitFeatures } from "./gaitFeatures";
import { jumpFeatures } from "./jumpFeatures";
import { locomotionFeatures } from "./locomotionFeatures";
import { terrainFeatures } from "./terrainFeatures";
import { custodyFeatures } from "./custodyFeatures";
import { reachFeatures } from "./reachFeatures";
import { toolFeatures } from "./toolFeatures";
import { handlingFeatures } from "./handlingFeatures";
import { fingerFeatures } from "./fingerFeatures";
import { leadFeatures } from "./leadFeatures";
import { reachArmFeatures } from "./reachArmFeatures";
import { socialFeatures } from "./socialFeatures";
import { strikeFeatures } from "./strikeFeatures";
import { touchFeatures } from "./touchFeatures";
import { weaponFeatures } from "./weaponFeatures";
import { dartFeatures } from "./dartFeatures";
import { householdFeatures } from "./householdFeatures";
import { faceRestFeatures } from "./faceRestFeatures";
import { playFeatures } from "./playFeatures";
import { surfaceFeatures } from "./surfaceFeatures";
import { musicFeatures } from "./musicFeatures";
import { benchFeatures } from "./benchFeatures";
import { pourFeatures } from "./pourFeatures";
import { utensilFeatures } from "./utensilFeatures";
import { sceneFeatures } from "./sceneFeatures";
import { helmetFeatures } from "./helmetFeatures";
import { medalFeatures } from "./medalFeatures";
import { floorStationFeatures } from "./floorStationFeatures";
import { lineWalkFeatures } from "./lineWalkFeatures";
import { fastenFeatures } from "./fastenFeatures";
import { ringFeatures } from "./ringFeatures";
import { propCueFeatures } from "./propCueFeatures";
import { violinFeatures } from "./violinFeatures";
import { percussionFeatures } from "./percussionFeatures";
import { conditioningMachineFeatures } from "./conditioningMachineFeatures";
import { dogPartnerFeatures } from "./dogPartnerFeatures";
import { sportStrikeFeatures } from "./sportStrikeFeatures";
import { selectiveSetDownFeatures } from "./selectiveSetDownFeatures";
import { bringFeatures } from "./bringFeatures";
import { sportFieldFeatures } from "./sportFieldFeatures";
import { writingFeatures } from "./writingFeatures";
import { jacketFeatures } from "./jacketFeatures";
import { rideFeatures } from "./rideFeatures";
import { relayFeatures } from "./relayFeatures";
import { carrierTakeFeatures } from "./carrierTakeFeatures";
import { golfFeatures } from "./golfFeatures";
import { workHeldFeatures } from "./workHeldFeatures";

/**
 * Every feature case, family by family. Each family states its cases in a file
 * of its own beside this one and adds one line here.
 *
 * @returns The cases, in report order. A family that failed to state its cases
 *   adds none; {@link listMotionFeatureFamilies} reports it.
 */
export function listMotionFeatureCases(): readonly IMotionFeatureCase[] {
  return listMotionFeatureFamilies().flatMap(({ cases }) => cases);
}

/** One family's cases, or why it could not state them. */
export interface IMotionFeatureFamily {
  /** The family's name. */
  family: string;

  /** Its cases; none when it failed. */
  cases: readonly IMotionFeatureCase[];

  /** What stopped it, such as a stock model that cannot be built. */
  failure?: Error;
}

/**
 * Every family with its cases. A family that cannot even state its cases, such
 * as one whose stock model is broken, carries its failure and leaves the other
 * families running; every consumer must report it.
 *
 * @returns The families, in report order.
 */
export function listMotionFeatureFamilies(): readonly IMotionFeatureFamily[] {
  return [
    ["aerial", aerialFeatures],
    ["bar", barFeatures],
    ["climb", climbFeatures],
    ["drill", drillFeatures],
    ["gaze", gazeFeatures],
    ["juggling", jugglingFeatures],
    ["everyday", everydayFeatures],
    ["floorStretch", floorStretchFeatures],
    ["conditioning", conditioningFeatures],
    ["manner", mannerFeatures],
    ["apparatus", apparatusFeatures],
    ["expressive", expressiveFeatures],
    ["affordance", affordanceFeatures],
    ["archery", archeryFeatures],
    ["crossbow", crossbowFeatures],
    ["rifle", rifleFeatures],
    ["court", courtFeatures],
    ["catch", catchFeatures],
    ["release", releaseFeatures],
    ["sport", sportFeatures],
    ["martialArt", martialArtFeatures],
    ["stageFight", stageFightFeatures],
    ["throw", throwFeatures],
    ["carrier", carrierFeatures],
    ["carrying", carryingFeatures],
    ["exchange", exchangeFeatures],
    ["exercise", exerciseFeatures],
    ["floor", floorFeatures],
    ["gymnastics", gymnasticsFeatures],
    ["mat", matFeatures],
    ["stretch", stretchFeatures],
    ["swim", swimFeatures],
    ["crouch", crouchFeatures],
    ["dress", dressFeatures],
    ["gesture", gestureFeatures],
    ["reaction", reactionFeatures],
    ["group", groupFeatures],
    ["gait", gaitFeatures],
    ["jump", jumpFeatures],
    ["locomotion", locomotionFeatures],
    ["terrain", terrainFeatures],
    ["tool", toolFeatures],
    ["custody", custodyFeatures],
    ["reach", reachFeatures],
    ["touch", touchFeatures],
    ["social", socialFeatures],
    ["handling", handlingFeatures],
    ["pour", pourFeatures],
    ["utensil", utensilFeatures],
    ["strike", strikeFeatures],
    ["lead", leadFeatures],
    ["grappling", grapplingFeatures],
    ["armWrestle", armWrestleFeatures],
    ["finger", fingerFeatures],
    ["reachArm", reachArmFeatures],
    ["weapon", weaponFeatures],
    ["dart", dartFeatures],
    ["household", householdFeatures],
    ["faceRest", faceRestFeatures],
    ["play", playFeatures],
    ["surface", surfaceFeatures],
    ["music", musicFeatures],
    ["bench", benchFeatures],
    ["scene", sceneFeatures],
    ["helmet", helmetFeatures],
    ["medal", medalFeatures],
    ["floor", floorStationFeatures],
    ["lineWalk", lineWalkFeatures],
    ["fasten", fastenFeatures],
    ["ring", ringFeatures],
    ["propCue", propCueFeatures],
    ["violin", violinFeatures],
    ["percussion", percussionFeatures],
    ["machine", conditioningMachineFeatures],
    ["dogPartner", dogPartnerFeatures],
    ["sportStrike", sportStrikeFeatures],
    ["selectiveSetDown", selectiveSetDownFeatures],
    ["bring", bringFeatures],
    ["sportField", sportFieldFeatures],
    ["writing", writingFeatures],
    ["jacket", jacketFeatures],
    ["ride", rideFeatures],
    ["relay", relayFeatures],
    ["carrierTake", carrierTakeFeatures],
    ["golf", golfFeatures],
    ["workHeld", workHeldFeatures],
  ].map(([family, list]) => listFamily(family as string, list as Family));
}

type Family = () => readonly IMotionFeatureCase[];

/** One family's cases, or the failure that stopped it. */
function listFamily(family: string, list: Family): IMotionFeatureFamily {
  try {
    return { family, cases: list() };
  } catch (error) {
    return {
      family,
      cases: [],
      failure: error instanceof Error ? error : new Error(String(error)),
    };
  }
}
