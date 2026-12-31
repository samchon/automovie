import type { IAutoMovieInstantReference, IAutoMovieStagingNumber, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bounded } from "../../../internal/statement/bounded";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { feetAfterCarry } from "./feetAfterCarry";

/** The passenger faces the bearer. The last step counts backwards for both the hips and the feet. */
export function passengerLanding(
  person: string, from: IAutoMovieInstantReference, arrives: number, lastStep?: IAutoMovieStagingNumber,
): readonly IAutoMovieStagingStatement[] {
  const z = lastStep === undefined ? 0 : sum({ value: lastStep, factor: -1 });
  const level = bounded(15);
  const landing = at("lands/arrival");
  return [
    AutoMovieMotionReach.bring({
      id: "lands", location: here(), from, end: onPart(person), target: shifted(held(onPart(person), STAGE_START), { z }),
      hold: { turnX: level, turnY: level, turnZ: level }, arrives, stance: UNSTATED,
    }),
    AutoMovieMotionContact.bear({
      id: "stands again", location: here(), from: landing, lasts: null,
      balanced: [person], pose: UNSTATED, ends: feetAfterCarry(person, z),
    }),
    { ...after("settled", landing, 0.8), location: here() },
  ];
}
