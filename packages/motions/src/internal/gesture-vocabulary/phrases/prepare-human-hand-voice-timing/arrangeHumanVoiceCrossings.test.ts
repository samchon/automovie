import { captureRefusal } from "../../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { arrangeHumanVoiceCrossings } from "./arrangeHumanVoiceCrossings";
import type { ICrossing } from "./ICrossing";

function axis(chord: ICrossing[], strum: boolean, nextBeat: number): string | undefined {
  return captureRefusal(AutoMovieMotionHumanRefusal, () => arrangeHumanVoiceCrossings(chord, strum, nextBeat))?.axis;
}

describe("arrangeHumanVoiceCrossings", () => {
  test("returns a chord with no authored crossing as given", () => {
    const chord: ICrossing[] = [{ index: 2 }, { index: 0 }];
    assert.equal(arrangeHumanVoiceCrossings(chord, true, 1), chord);
    assert.deepEqual(chord, [{ index: 2 }, { index: 0 }]);
  });

  test("orders a strum by its crossing seconds, upstroke or downstroke", () => {
    assert.deepEqual(
      arrangeHumanVoiceCrossings([{ index: 0, sound: 0.25 }, { index: 1, sound: 0.3 }, { index: 2, sound: 0.35 }], true, 1)
        .map(({ index }) => index),
      [0, 1, 2],
    );
    // Strings ordered low to high but crossed high to low: the arrangement follows the clock.
    assert.deepEqual(
      arrangeHumanVoiceCrossings([{ index: 0, sound: 0.35 }, { index: 1, sound: 0.3 }, { index: 2, sound: 0.25 }], true, 1)
        .map(({ index }) => index),
      [2, 1, 0],
    );
  });

  test("keeps a plucked chord in string order and lets it leave strings unsounded", () => {
    assert.deepEqual(
      arrangeHumanVoiceCrossings([{ index: 0, sound: 0.35 }, { index: 1 }, { index: 2, sound: 0.25 }], false, 1)
        .map(({ index }) => index),
      [0, 1, 2],
    );
  });

  test("refuses a strum that misses a string, turns back or crosses two strings at once", () => {
    assert.equal(axis([{ index: 0, sound: 0.25 }, { index: 1 }], true, 1), "notes[1].fretTiming");
    assert.equal(axis([{ index: 0, sound: 0.25 }, { index: 1, sound: 0.35 }, { index: 2, sound: 0.3 }], true, 1), "notes[2].fretTiming.sound");
    assert.equal(axis([{ index: 0, sound: 0.25 }, { index: 1, sound: 0.25 }], true, 1), "notes[1].fretTiming.sound");
  });

  test("refuses a crossing on or after the next beat", () => {
    assert.equal(axis([{ index: 0, sound: 0.25 }, { index: 3, sound: 1 }], false, 1), "notes[3].fretTiming.sound");
    assert.equal(arrangeHumanVoiceCrossings([{ index: 0, sound: 0.999 }], false, 1).length, 1);
  });
});
