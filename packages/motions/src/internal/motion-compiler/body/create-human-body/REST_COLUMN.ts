import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The rig's rest column, unaligned: the trunk, neck and head at their rest
 * angles and no forward lean, the record the quiet-stance alignment is solved
 * from (`standUpright.align`).
 */
export const REST_COLUMN: IAutoMovieMotionHumanBody["upright"] = {
  joints: {},
  lean: 0,
};
