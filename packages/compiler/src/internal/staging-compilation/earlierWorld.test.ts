import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { earlierWorld } from "./earlierWorld";
import { worldName } from "./worldName";

/** The box goes to places at half of the time, each by a statement of its own. */
const goes = (...ids: readonly string[]): IAutoMovieResolvedStaging =>
  timeStaging(createDrive(ids.map((id, index) => goalOnPlace(id, atMoment("half", index / 8), onBody("box"), { x: 1, y: 0, z: 1 })))).staging;

/** The world of a reading without some statements. */
const without = (staging: IAutoMovieResolvedStaging, ...ids: readonly string[]): string =>
  worldName(staging, new Set(ids.map((id) => staging.statements.findIndex(({ address }) => address.path[0] === id))));

describe("The name of a movement without some statements", (): void => {
  test("the order counts for nothing, and neither do the numbers of a reading", (): void => {
    const [few, more] = [goes("a", "b"), goes("c", "a", "b")];
    assert.equal(without(few, "a", "b"), without(few, "b", "a"));
    assert.equal(without(few, "a", "b"), without(more, "a", "b"));
    assert.notEqual(without(few, "a"), without(few, "b"));
    assert.notEqual(without(few, "a"), worldName.BASE);
  });
});

describe("The movement that a world goes on from", (): void => {
  const [before, after] = [goes("a", "b", "dropped"), goes("a", "b", "taken")];
  const [a, b] = [without(before, "a"), without(before, "b")];
  const from = (world: string, ...worlds: readonly string[]): string | null | undefined => earlierWorld({ world, worlds, before, after });

  test("it is the one of the same name", (): void => {
    assert.equal(from(a, b, a), a);
    assert.equal(from(worldName.BASE, a, worldName.BASE), worldName.BASE);
  });

  test("a statement that only one of the readings has does not part them", (): void => {
    assert.equal(from(without(after, "a", "taken"), b, a), a);
    const dropped: string = without(before, "a", "dropped");
    assert.equal(from(a, b, dropped), dropped);
  });

  test("one that leaves out nothing but what is new was the declared movement", (): void => {
    assert.equal(from(without(after, "taken"), a), null);
  });

  test("one that nobody has played is told apart from it", (): void => {
    assert.equal(from(without(after, "a", "b"), a, b, worldName.BASE), undefined);
    assert.equal(from(worldName.BASE, a), undefined);
  });
});
