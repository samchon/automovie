import { aerialFeatures } from "./aerialFeatures";
import { affordanceFeatures } from "./affordanceFeatures";
import { archeryFeatures } from "./archeryFeatures";
import { barFeatures } from "./barFeatures";
import { climbFeatures } from "./climbFeatures";
import { expressiveFeatures } from "./expressiveFeatures";
import { courtFeatures } from "./courtFeatures";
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
import { touchFeatures } from "./touchFeatures";

/**
 * Every feature case, family by family. Each family states its cases in a file
 * of its own beside this one and adds one line here.
 *
 * @returns The cases, in report order.
 */
export function listMotionFeatureCases(): readonly IMotionFeatureCase[] {
  return [
    ...aerialFeatures(),
    ...barFeatures(),
    ...climbFeatures(),
    ...expressiveFeatures(),
    ...affordanceFeatures(),
    ...archeryFeatures(),
    ...crossbowFeatures(),
    ...rifleFeatures(),
    ...courtFeatures(),
    ...martialArtFeatures(),
    ...stageFightFeatures(),
    ...throwFeatures(),
    ...carrierFeatures(),
    ...carryingFeatures(),
    ...exchangeFeatures(),
    ...exerciseFeatures(),
    ...floorFeatures(),
    ...gymnasticsFeatures(),
    ...matFeatures(),
    ...stretchFeatures(),
    ...swimFeatures(),
    ...crouchFeatures(),
    ...dressFeatures(),
    ...gestureFeatures(),
    ...reactionFeatures(),
    ...groupFeatures(),
    ...gaitFeatures(),
    ...jumpFeatures(),
    ...locomotionFeatures(),
    ...terrainFeatures(),
    ...toolFeatures(),
    ...custodyFeatures(),
    ...reachFeatures(),
    ...touchFeatures(),
  ];
}
