import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanSkinHold } from "./IHumanSkinHold";

/**
 * State where the turns of the limbs end in the skin of a person.
 *
 * The ribs carry the side of the chest up to the armpit, and the hip bone the side of the
 * pelvis. A share of the limb below the chest ring would move the side of the trunk by the
 * height below the joint times the turn, which took 35 mm from the breadth of a chest and left
 * light under the hanging arm. Each upper-arm ring starts slightly distal of `axillaHeight` so
 * the perpendicular cut of an A-pose arm clears the chest ring cleanly instead of overwriting
 * chest-ring vertices at the axillary floor and forcing a single-triangle weight cliff under
 * arm swing. Between both rings the armpit folds smoothly.
 *
 * A leg gets no ring of its own: it stands only 4 degrees from where it is bound, and a seated one turns by 90 beside the
 * crotch, where a ring has no way to fade over.
 *
 * @param measures The person's measures, millimetres.
 */
export function humanSkinHolds(
  { axillaHeight, stature }: Pick<IAutoMovieHumanBodyMeasures, "axillaHeight" | "stature">,
): readonly IHumanSkinHold[] {
  const armHeight: number = (axillaHeight - AXILLA_BLEND * stature) / 1000;
  return [
    { bone: "chest", toward: null, height: axillaHeight / 1000 },
    { bone: "hips", toward: null, height: CREST * stature / 1000 },
    ...(["left", "right"] as const).map((side): IHumanSkinHold => ({
      bone: `${side}UpperArm`,
      toward: `${side}LowerArm`,
      height: armHeight,
    })),
  ];
}

/** Height of the top of the hip bone as a share of the stature. ESTIMATE from surveyed heights of the iliac crest, 0.60 in both sexes. */
const CREST: number = 0.6;
/**
 * Distal clearance of the upper-arm ring below `axillaHeight`, as a share of stature,
 * so the tilted A-pose arm cut leaves an anatomical blend band beside the chest ring
 * instead of pinching the inferior axillary floor under deep arm swings.
 */
const AXILLA_BLEND: number = 0.025;
