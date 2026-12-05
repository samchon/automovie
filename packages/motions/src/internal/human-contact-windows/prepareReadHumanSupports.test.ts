import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { preparedMotion } from "../../../../../test/src/features/internal/prepared/preparedMotion";
import { prepareReadHumanSupports } from "./prepareReadHumanSupports";

/** A foot planted throughout, a seat bearing from three quarters on, and a grip. */
const CONTACTS: IAutoMovieMotionHumanPreparedContact[] = [
  { part: "leftFoot", kind: "plant", support: { kind: "ground" }, start: 0, end: 1 },
  { part: "seat", kind: "seat", support: { kind: "prop", subject: "stool", point: "disc" }, start: 0.75, end: 1 },
  { part: "rightHand", kind: "grip", support: { kind: "prop", subject: "rail", point: "bar" }, start: 0, end: 1 },
];

/** A four-second segment placed at film second 2. */
function segment(ends?: { kind: "airborne" }) {
  return {
    offset: 2,
    motion: { ...preparedMotion.of([]), end: 4, contacts: CONTACTS, ...(ends === undefined ? {} : { ends }) },
  };
}

test("stands on both feet before any action", () => {
  assert.deepEqual(
    prepareReadHumanSupports(undefined)(0).map(({ part }) => part),
    ["leftFoot", "rightFoot"],
  );
});

test("opens each bearing window at its share of the placed segment, grips aside", () => {
  const read = prepareReadHumanSupports(segment());
  // 4.5 s is 5/8 of the way: the seat has not yet borne.
  assert.deepEqual(read(4.5).map(({ part }) => part), ["leftFoot"]);
  // 5 s is exactly 3/4: the seat bears from its first instant.
  const seated = read(5);
  assert.deepEqual(seated.map(({ part }) => part), ["leftFoot", "seat"]);
  assert.deepEqual(seated[1], { part: "seat", kind: "seat", support: { kind: "prop", subject: "stool", point: "disc" } });
  // A terminal window stays open after the segment, and reads in any order agree.
  assert.deepEqual(read(9).map(({ part }) => part), ["leftFoot", "seat"]);
  assert.deepEqual(read(4.5).map(({ part }) => part), ["leftFoot"]);
});

test("bears nothing from the takeoff of a segment that ends airborne", () => {
  const read = prepareReadHumanSupports(segment({ kind: "airborne" }));
  assert.deepEqual(read(5.9).map(({ part }) => part), ["leftFoot", "seat"]);
  assert.deepEqual(read(6), []);
});
