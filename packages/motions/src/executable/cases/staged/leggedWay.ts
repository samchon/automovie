import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";
import { levelOf } from "./levelOf";

/** `AutoMovieMotionLegs` for an animal that was placed facing ahead: the act `<animal> goes`. */
export function leggedWay({ animal, ...gait }: leggedWay.IGait): readonly IAutoMovieStagingStatement[] {
  const { id } = animal.body;
  const trunk: IAutoMovieFrameReference = levelOf(animal);
  return [
    AutoMovieMotionLegs.go({ ...gait, id: `${id} goes`, location: here(), from: STAGE_START, body: id, trunk }),
  ];
}
export namespace leggedWay {
  /** How an animal goes. */
  export interface IGait extends Omit<AutoMovieMotionLegs.IGo, "id" | "location" | "from" | "until" | "body" | "trunk" | "stride"> {
    readonly animal: IPlacedModel;

    /** Metres to the left and ahead that it comes on in a pass. */
    readonly stride: { readonly x?: number; readonly z?: number };
  }
}
