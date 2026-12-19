import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { hold } from "./hold";

/** A performer read only through its holds. */
function person(): IAutoMovieMotionHumanSegment.IPerson {
  return { holds: [] } as unknown as IAutoMovieMotionHumanSegment.IPerson;
}

/** A segment whose only action leaves `prop` held in the right hand. */
function segment(
  contacts: readonly IAutoMovieMotionHumanPreparedContact[],
): Omit<IAutoMovieMotionHumanSegment, "composed"> {
  return {
    name: "carry",
    entry: 1,
    offset: 0,
    entryTime: 0,
    end: 2,
    motion: {
      end: 2,
      events: [{ name: "release", time: 1 }],
      contacts,
      holds: [
        {
          side: "right",
          prop: "arrow",
          fingers: {},
          start: 0,
        },
      ],
    } as unknown as IAutoMovieMotionHumanPrepared,
  } as unknown as Omit<IAutoMovieMotionHumanSegment, "composed">;
}

function grip(
  start: number,
  end: number,
  prop: string = "arrow",
): IAutoMovieMotionHumanPreparedContact {
  return {
    part: "rightHand",
    kind: "grip",
    support: { kind: "prop", subject: prop },
    start,
    end,
  } as unknown as IAutoMovieMotionHumanPreparedContact;
}

describe("hold", () => {
  test("keeps the hold open when no matching prop grip contact exists", () => {
    const personHolds: IAutoMovieMotionHumanSegment.IPerson = person();
    const result = hold(personHolds, segment([]), false);
    assert.ok(result.success);
    result.value.place({} as IAutoMovieMotionHumanSegment);
    assert.equal(personHolds.holds[0]!.end, Infinity);
  });

  test("keeps the hold open when a matching grip starts after the hold", () => {
    const personHolds: IAutoMovieMotionHumanSegment.IPerson = person();
    const result = hold(personHolds, segment([grip(0.5, 1)]), false);
    assert.ok(result.success);
    result.value.place({} as IAutoMovieMotionHumanSegment);
    assert.equal(personHolds.holds[0]!.end, Infinity);
  });

  test("closes the hold at the end of a matching grip that covers it", () => {
    const personHolds: IAutoMovieMotionHumanSegment.IPerson = person();
    const result = hold(personHolds, segment([grip(0, 0.5)]), false);
    assert.ok(result.success);
    result.value.place({} as IAutoMovieMotionHumanSegment);
    assert.equal(personHolds.holds[0]!.end, 1);
  });
});
