import type { IAutoMovieStagingMeeting, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { readStaged } from "../test/readStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

const meeting = (
  id: string,
  law: IAutoMovieStagingMeetingLaw,
  rank?: number,
  [a, b]: readonly [string, string] = ["a", "b"],
  [from, to]: readonly [string, string] = ["begin", "end"],
): IAutoMovieStagingMeeting => ({
  type: "meeting", id, during: spanOf(atMoment(from), atMoment(to)),
  a: { bodies: [a] }, b: { bodies: [b] }, law, ...(rank !== undefined && { rank }),
});

/** The conflicts told of two meetings, by the statement that each warning stands at. */
function told(first: IAutoMovieStagingMeeting, second: IAutoMovieStagingMeeting): readonly string[] {
  const read = readStaged({
    ...TRIAL_SETTING, id: "meets", end: atMoment("end"),
    bodies: ["a", "b", "c"].map((id) => placeBody(id, drawChain(id, [{ length: 1, solids: [{
      kind: "box", id: "box", material: "steel", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }] }]))),
    statements: [momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1), first, second],
  });
  acceptStaged(read);
  return (read.warnings ?? [])
    .filter(({ kind }) => kind === "conflict")
    .map(({ segments }) => segments.join("."));
}

describe("Meetings of one rank that state unlike laws", (): void => {
  const clear: IAutoMovieStagingMeetingLaw = { type: "clear", margin: 0.1, yields: "a" };
  const pass: IAutoMovieStagingMeetingLaw = { type: "pass" };

  const warned: readonly (readonly [name: string, first: IAutoMovieStagingMeeting, second: IAutoMovieStagingMeeting])[] = [
    ["name the same two bodies", meeting("one", clear, 1), meeting("two", pass, 1)],
    ["name them the other way round and let the same name, which is the other side, give way",
      meeting("one", clear, 1), meeting("two", clear, 1, ["b", "a"])],
  ];
  for (const [name, first, second] of warned)
    test(`are told where they ${name}`, (): void => {
      assert.deepEqual(told(first, second), ["statements.4.rank"]);
      assert.deepEqual(told(second, first), ["statements.4.rank"]);
    });

  const quiet: readonly (readonly [name: string, first: IAutoMovieStagingMeeting, second: IAutoMovieStagingMeeting])[] = [
    ["have no rank", meeting("one", clear), meeting("two", pass)],
    ["have unlike ranks", meeting("one", clear, 1), meeting("two", pass, 2)],
    ["state one law", meeting("one", clear, 1), meeting("two", clear, 1)],
    ["state one law with the sides turned", meeting("one", clear, 1),
      meeting("two", { type: "clear", margin: 0.1, yields: "b" }, 1, ["b", "a"])],
    ["name another body", meeting("one", clear, 1), meeting("two", pass, 1, ["a", "c"])],
    ["hold one after the other", meeting("one", clear, 1, ["a", "b"], ["begin", "middle"]),
      meeting("two", pass, 1, ["a", "b"], ["middle", "end"])],
  ];
  for (const [name, first, second] of quiet)
    test(`are not told where they ${name}`, (): void => {
      assert.deepEqual(told(first, second), []);
    });
});
