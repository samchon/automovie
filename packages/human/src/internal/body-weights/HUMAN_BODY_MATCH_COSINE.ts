/**
 * AutoMovie's normal gate, pinned on either side of 35 degrees by
 * prepareHumanBodyWeightSlotQuery.test.ts. RobustSkinWeightsTransferCode
 * a60263c src/utils.py:95-102 takes the angle as an argument. Its example
 * src/sphere_to_plane_transfer.py:48 uses 30 degrees.
 */
export const HUMAN_BODY_MATCH_COSINE = Math.cos(35 * Math.PI / 180);
