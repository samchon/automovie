import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { propAct } from "./propAct";

/**
 * A shot waits in the mouth of a barrel until a charge parts both along the barrel.
 *
 * The speed is that between them, so the weapon gets the same momentum the other way: the act
 * `<shot> waits`.
 */
export function chargedShot({ shot, muzzle, radius, speed, leaves }: chargedShot.ICharge): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({
    id: `${shot} waits`, location: here(), from: STAGE_START, a: shifted(muzzle, { y: -radius }), b: onPart(shot, "body"), lead: 1, hold: propAct.ANYHOW,
    end: { over: 0, speed, speedTolerance: 0.02 * speed }, lasts: leaves, stance: UNSTATED,
  });
}
export namespace chargedShot {
  /** What is shot off, out of what and how fast. */
  export interface ICharge {
    /** Id of the ball, whose site `body` is its middle. */
    readonly shot: string;

    /** Mouth of the barrel, whose `+Y` runs out of it. */
    readonly muzzle: IAutoMovieFrameReference;

    /** Metres of the radius of the ball. */
    readonly radius: number;

    /** Metres a second with which it leaves the barrel. */
    readonly speed: number;

    /** When it leaves, such as the moment `launch` of the shot. */
    readonly leaves: IAutoMovieInstantReference;
  }
}
