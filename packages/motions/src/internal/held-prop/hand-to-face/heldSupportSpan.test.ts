import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { heldSupportPhrase } from "./heldSupportPhrase";
import { heldSupportSpan } from "./heldSupportSpan";

// A camera presented in both hands: a 0.8 s approach, a 0.5 s stroke ending
// on the shutter, the authored hold and a 0.4 s return, with the support's
// 0.4 s transport and the 0.11625 s keypress of the `press.hold` default. The
// support closes by 0.8 + 0.4 = 1.2 s and the shutter falls at 1.7 s.
test.each([0, 0.3])(
  "the support grips through the shutter's press after an authored hold of %s s",
  (hold: number): void => {
    const phrase: ReturnType<typeof motionClockPhrase> = motionClockPhrase(
      heldSupportPhrase({ prepare: 0.8, attack: 0.5, hold, retract: 0.4 }, 0.4, 0.11625),
    );
    assert.ok(phrase.success);
    const clock: IAutoMovieMotionClock = phrase.value;
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = heldSupportSpan(clock);
    const shutter: number = clock.time("stroke");
    assert.ok(nclose(shutter, 1.7));
    assert.ok(nclose(span.start, 0.8) && nclose(span.ready, 1.2));
    assert.ok(
      span.ready <= shutter && shutter < span.relax,
      "the grip holds the shutter instant",
    );
    // The grip lasts while the key is down and the authored hold after it,
    // then opens over 0.4 s and is back before the holding arm returns.
    assert.ok(nclose(span.relax - shutter, 0.11625 + hold));
    assert.ok(nclose(span.end - span.relax, 0.4));
    assert.ok(nclose(clock.end - span.end, 0.4));
  },
);
