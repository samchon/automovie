import type { IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";
import { AXES } from "./AXES";
import { levelOf } from "./levelOf";
import { promised } from "./promised";

/** `AutoMovieMotionLegs` for an animal that was placed facing ahead: the act `<animal> goes`, and the promise that it comes as far as sent. */
export function leggedWay({ animal, ...gait }: leggedWay.IGait): readonly IAutoMovieStagingStatement[] {
  const { id } = animal.body;
  const { stride: { x = 0, z = 0 } } = gait;
  const trunk: IAutoMovieFrameReference = levelOf(animal);
  const [along, metres] = Math.abs(x) > Math.abs(z) ? [AXES.left, x] : [AXES.ahead, z];
  const far: number = metres * AutoMovieMotionLegs.passed(gait);
  return [
    AutoMovieMotionLegs.go({ ...gait, id: `${id} goes`, location: here(), from: STAGE_START, body: id, trunk }),
    promised(`${id} comes along`, here(), at(STAGE_START.id, AutoMovieMotionLegs.lasts(gait)), { type: "distance", from: held(trunk, STAGE_START), to: trunk, along }, { least: far - 0.02, most: far + 0.02 }),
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
