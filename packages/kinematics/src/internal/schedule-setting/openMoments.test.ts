import type { IAutoMovieInstantReference, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

const block = (id: string, x: number) =>
  placeBody(
    id,
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
    { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
    true,
  );

/** An instant that would like to come some seconds behind another one. */
const beat = (id: string, after: string, prefers: number): IAutoMovieStagingStatement => ({
  type: "instant", id, bounds: [{ after: atMoment(after), least: 0, prefers }],
});

const contact = (id: string, from: string, to: string): IAutoMovieStagingStatement =>
  meetAt(id, spanOf(atMoment(from), atMoment(to)), onBody("front"), onBody("back"));

/**
 * The seconds of three beats that would like to come at 0.5, 1.5 and 2.5 s, where they come.
 *
 * Three contacts last from one beat to the next, and all of them are called off at 0.75 s.
 */
function timeBeats(
  end: IAutoMovieInstantReference | undefined,
  ...others: readonly IAutoMovieStagingStatement[]
): { readonly beats: ReadonlyMap<string, number>; readonly end: number } {
  const { staging, schedule: { seconds } } = timeStaging({
    ...TRIAL_SETTING, id: "beats", ...(end === undefined ? {} : { end }),
    bodies: [block("front", 0), block("back", 1)],
    statements: [
      momentAt("begin", 0), momentAt("cut", 0.75),
      beat("first", "begin", 0.5), beat("second", "first", 1), beat("third", "second", 1),
      {
        type: "group", id: "act", until: atMoment("cut"),
        statements: [contact("one", "../begin", "../first"), contact("two", "../first", "../second"), contact("three", "../second", "../third")],
      },
      ...others,
    ],
  });
  return {
    beats: new Map(["first", "second", "third"].flatMap((id): readonly (readonly [string, number])[] => {
      const { from } = staging.statements.find(({ address }) => address.path[0] === id)!;
      return from === -1 ? [] : [[id, seconds[from]!]];
    })),
    end: seconds[1]!,
  };
}

function isAt(beats: ReadonlyMap<string, number>, expected: Readonly<Record<string, number>>): void {
  assert.deepEqual([...beats.keys()], Object.keys(expected));
  for (const [id, second] of Object.entries(expected)) near(beats.get(id)!, second, 1e-3, id);
}

describe("The beats of a movement that is called off", (): void => {
  const END: IAutoMovieStagingStatement = momentAt("end", 2);

  test("an end of the staging before the last beat hurries none of them", (): void => {
    const { beats, end } = timeBeats(atMoment("end"), END);
    // The second contact is under way at the call. The third beat would come after the staging.
    isAt(beats, { first: 0.5, second: 1.5 });
    near(end, 2, 1e-3, "end");
  });

  test("a contact that goes on brings its beat, and those before it, into the staging", (): void => {
    const { beats, end } = timeBeats(atMoment("end"), END, contact("stays", "begin", "third"));
    // 2.5 s are played in 2 s, each beat in proportion.
    isAt(beats, { first: 0.4, second: 1.2, third: 2 });
    near(end, 2, 1e-3, "end");
  });

  test("a staging that ends with a beat lasts until it", (): void => {
    const { beats, end } = timeBeats(atMoment("third"));
    isAt(beats, { first: 0.5, second: 1.5, third: 2.5 });
    near(end, 2.5, 1e-3, "end");
  });

  test("a staging without a stated end lasts to its last beat", (): void => {
    const { beats, end } = timeBeats(undefined);
    isAt(beats, { first: 0.5, second: 1.5, third: 2.5 });
    near(end, 2.5, 1e-3, "end");
  });
});
