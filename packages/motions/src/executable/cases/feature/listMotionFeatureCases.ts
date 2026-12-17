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
    ["aerial", aerialFeatures],
    ["bar", barFeatures],
    ["climb", climbFeatures],
    ["expressive", expressiveFeatures],
    ["affordance", affordanceFeatures],
    ["archery", archeryFeatures],
    ["crossbow", crossbowFeatures],
    ["rifle", rifleFeatures],
    ["court", courtFeatures],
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
  ].flatMap(([family, list]) => listFamily(family as string, list as Family));
}

type Family = () => readonly IMotionFeatureCase[];

/**
 * One family's cases. A family that cannot even state its cases, such as one
 * whose stock model is broken, becomes one failing case of its own, so the other
 * families still run.
 */
function listFamily(
  family: string,
  list: Family,
): readonly IMotionFeatureCase[] {
  try {
    return list();
  } catch (error) {
    return [
      {
        name: `${family}-cases-cannot-be-listed`,
        performers: [{ subject: "a", body: "m-average" }],
        get composition(): never {
          throw error;
        },
        promises: [{ type: "last", instants: [{ type: "film", bound: "end" }] }],
      } as never,
    ];
  }
}
