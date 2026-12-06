import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";

describe("readHumanAuditContactWindows", () => {
  // A 5 s film: a wave whose clock starts at 0, takes the body at 0.5 s and is
  // cut at 2 s, then a 1 s nod from 2 s to its own end at 3 s.
  const spans: IAutoMovieMotionHumanAuditMotion.ISpan[] = [
    {
      name: "wave",
      offset: 0,
      entryTime: 0.5,
      end: 2,
      plan: {
        end: 2,
        contacts: [
          { part: "rightFoot", kind: "plant", start: 0, end: 0.5, support: { kind: "ground" } },
          { part: "leftHand", kind: "grip", start: 0.9, end: 1, support: { kind: "prop", subject: "cup" } },
          { part: "leftFoot", kind: "plant", start: 0, end: 0.1, support: { kind: "ground" } },
        ],
      },
    },
    {
      name: "nod",
      offset: 2,
      entryTime: 2,
      end: 3,
      plan: {
        end: 1,
        contacts: [
          { part: "leftFoot", kind: "plant", start: 0.5, end: 1, support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", start: 0, end: 0.5, support: { kind: "ground" } },
        ],
      },
    },
  ];

  test("clips shares to the held span and drops a window the clip empties", () => {
    // The wave's plant starts at its entry; its grip keeps 1.8 to 2 s because
    // the cut wave is not the last action; its early plant ends before entry.
    assert.deepEqual(rows(film(spans)).slice(0, 2), [
      ["wave", "rightFoot", 0.5, 1],
      ["wave", "leftHand", 1.8, 2],
    ]);
  });

  test("holds a full-length window of the last uncut action to the film's end", () => {
    assert.deepEqual(rows(film(spans)).slice(2), [
      ["nod", "leftFoot", 2.5, 5],
      ["nod", "rightFoot", 2, 2.5],
    ]);
  });

  test("ends a cut last action's window at the cut", () => {
    const cut: IAutoMovieMotionHumanAuditMotion.ISpan = { ...spans[1]!, end: 2.8 };
    assert.deepEqual(rows(film([cut]))[0], ["nod", "leftFoot", 2.5, 2.8]);
  });

  test("reads no window without an action", () => {
    assert.deepEqual(readHumanAuditContactWindows(film([]), "a"), []);
  });

  test("reads the subject's spans once", () => {
    let reads: number = 0;
    const motion: IAutoMovieMotionHumanAuditMotion = {
      ...film(spans),
      segments: (subject: string) => {
        ++reads;
        assert.equal(subject, "a");
        return spans;
      },
    };
    readHumanAuditContactWindows(motion, "a");
    assert.equal(reads, 1);
  });
});

/** A 5 s film of the given spans with no displayed bones. */
function film(
  spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[],
): IAutoMovieMotionHumanAuditMotion {
  return { end: 5, bones: () => () => [], segments: () => spans };
}

/** Each window as its action, part and film seconds. */
function rows(
  motion: IAutoMovieMotionHumanAuditMotion,
): [string, string, number, number][] {
  return readHumanAuditContactWindows(motion, "a").map((w) => [
    w.action,
    w.contact.part,
    w.start,
    w.end,
  ]);
}
