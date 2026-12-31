import type { IAutoMovieStagingNumber } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { gone } from "../../../internal/statement/gone";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/** Both heels and toe pads shifted from their initial places along the person's original heading. */
export function feetAfterCarry(person: string, z: IAutoMovieStagingNumber): AutoMovieMotionContact.IBear["ends"] {
  const foot = (part: string) => {
    const b = onPart(person, part);
    return { a: gone(facing(held(b, STAGE_START)), { z }, onPart(person), STAGE_START), b, hold: {} };
  };
  return [foot("leftHeel"), foot("leftToePads"), foot("rightHeel"), foot("rightToePads")];
}
