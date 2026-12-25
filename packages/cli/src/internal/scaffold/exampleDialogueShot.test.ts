import type { IAutoMovieShotBound } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as dialogueShot from "../../../scaffold/production/src/examples/dialogueShot";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

function withSourceEnd(end: IAutoMovieShotBound): dialogueShot.IDialogue {
  const made: dialogueShot.IDialogue = dialogueShot.dialogueShot();
  const [entry, ...rest] = made.sequence.entries;
  assert.ok(entry !== undefined && entry.type === "play" && entry.shot.type === "shot");
  return {
    ...made,
    sequence: {
      ...made.sequence,
      entries: [
        {
          ...entry,
          shot: {
            ...entry.shot,
            source: { ...entry.shot.source, end },
          },
        },
        ...rest,
      ],
    },
  };
}

describe("the examples of a new production", (): void => {
  test("dialogueShot admits its declarations, schedule, and opening-pose film preparation", (): void => {
    compileShippedExample("dialogueShot", dialogueShot);
  });

  test("rejects a sequence whose source overruns the staging end", (): void => {
    assert.throws((): void => {
      compileShippedExample("dialogueShot", {
        dialogueShot: (): dialogueShot.IDialogue =>
          withSourceEnd({ type: "second", seconds: 99 }),
      });
    }, /runs from 0 s to 99 s/u);
  });

  test("rejects a sequence whose source references a missing instant", (): void => {
    assert.throws((): void => {
      compileShippedExample("dialogueShot", {
        dialogueShot: (): dialogueShot.IDialogue =>
          withSourceEnd({
            type: "moment",
            path: ["missing"],
            passes: [],
            side: "at",
            offset: 0,
          }),
      });
    }, /no moment with this name/u);
  });
});
