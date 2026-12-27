import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanSkinHold } from "./IHumanSkinHold";

/**
 * State where the turns of the limbs end in the skin of a person.
 *
 * An arm is taped at the armpit, and from there down nothing of the trunk lies under its skin. The ribs carry the side of the
 * chest up to the same armpit, and the hip bone the side of the pelvis. A share of the limb there would move the side of the
 * trunk by the height below the joint times the turn, which took 35 mm from the breadth of a chest and left light under the
 * hanging arm. Between both rings the armpit folds, as it does under every hanging arm.
 *
 * A leg gets no ring of its own: it stands only 4 degrees from where it is bound, and a seated one turns by 90 beside the
 * crotch, where a ring has no way to fade over.
 *
 * @param measures The person's measures, millimetres.
 */
export function humanSkinHolds(
  { axillaHeight, stature }: Pick<IAutoMovieHumanBodyMeasures, "axillaHeight" | "stature">,
): readonly IHumanSkinHold[] {
  return [
    { bone: "chest", toward: null, height: axillaHeight / 1000 },
    { bone: "hips", toward: null, height: CREST * stature / 1000 },
    ...(["left", "right"] as const).map((side): IHumanSkinHold => ({ bone: `${side}UpperArm`, toward: `${side}LowerArm`, height: axillaHeight / 1000 })),
  ];
}

/** Height of the top of the hip bone as a share of the stature. ESTIMATE from surveyed heights of the iliac crest, 0.60 in both sexes. */
const CREST: number = 0.6;
