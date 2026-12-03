import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";

/*
 * A prop's keys as the motion moves it: in the world, or in a live input's
 * frame, which is a hand's own for a prop moved in the hand.
 */
export interface IHumanPropTrackKeys extends IHumanTrackKeys {
  /* The prop's subject. */
  prop: string;

  /* The live input whose frame the keys are in; the world when absent. */
  input?: string;

  /* The place's keys, metres. */
  position: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];

  /* The rotation's keys. */
  rotation: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[];
}
