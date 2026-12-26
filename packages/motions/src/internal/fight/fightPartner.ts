import type { IAutoMovieFrameOffset, IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { held } from "../statement/held";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { limbsOf } from "../whole-body/limbsOf";
import { BLOWS } from "./BLOWS";

/** Where the hips of a partner of the same size are for a blow: so far ahead that it lands, and facing back. */
export function fightPartner({ body, kind, stood }: fightPartner.IPartner): IAutoMovieFrameOffset {
  return shifted(held(onPart(body), stood), { z: limbsOf(body).leg(BLOWS[kind].distance) }, leaning({ yaw: 180 }));
}
export namespace fightPartner {
  /** Whose blow it is, and when that body stood where it strikes from. */
  export interface IPartner {
    readonly body: IAutoMovieMotionBody;
    readonly kind: keyof typeof BLOWS;
    readonly stood: IAutoMovieInstantReference;
  }
}
