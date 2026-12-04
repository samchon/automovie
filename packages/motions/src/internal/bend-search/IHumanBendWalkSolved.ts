import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { IHumanBendSearchContinued } from "./IHumanBendSearchContinued";

/*
 * An elbow search continued along a sequence of requests, each from the seed of
 * the one before (`humanBendSearchContinued`): the continuation
 * a plan's knot track takes along its knots (`motionHumanBendTrack`).
 */

/** A solved elbow candidate and its continuation seed. */
export type IHumanBendWalkSolved = Exclude<
  ReturnType<(near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string>,
  string
>;
