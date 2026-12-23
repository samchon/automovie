import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPropGrips } from "./checkPropGrips";

type Row = Pick<IAutoMoviePerformanceReader.ICustody, "prop" | "carrier" | "bone" | "interval">;
type Contact = Pick<IAutoMoviePerformanceReader.IContact, "kind" | "performer" | "part" | "support" | "start" | "end">;

/** What the check says of a film whose custody and contacts are given; no pose is read without a measured grip. */
function unread(custody: Row[], contacts: Contact[] = []): string[] {
  const performance: unknown = { interval: { start: 0, end: 4 }, actions: [], custody, contacts };
  return checkPropGrips.measure(performance as IAutoMoviePerformanceReader).unread
    .map(({ subject, part, held }: checkPropGrips.IUnread): string => `${subject} ${part} ${held}`);
}

const cup: Row = { prop: "cup", carrier: "ana", bone: "rightHand", interval: { start: 1, end: 3 } };

test("a hand that takes a prop with no grip declared on it is a finding", (): void => {
  assert.deepEqual(unread([cup]), ["ana rightHand cup"]);
  // A grip of the other hand, of another prop or after the taking is none of this one.
  const grip: Contact = {
    kind: "grip", performer: "ana", part: "leftHand", support: { kind: "prop", subject: "cup" }, start: 1, end: 1,
  };
  assert.deepEqual(unread([cup], [grip]), ["ana rightHand cup"]);
});

test("a prop carried from the start, by the body or on from an earlier row is not taken anew", (): void => {
  assert.deepEqual(unread([{ ...cup, interval: { start: 0, end: 3 } }]), []);
  assert.deepEqual(unread([{ ...cup, bone: "hips" }]), []);
  assert.deepEqual(unread([cup, { ...cup, interval: { start: 3, end: 4 } }]), ["ana rightHand cup"]);
  // Another hand that takes it over does.
  assert.deepEqual(
    unread([{ ...cup, interval: { start: 0, end: 3 } }, { ...cup, bone: "leftHand", interval: { start: 3, end: 4 } }]),
    ["ana leftHand cup"],
  );
});
