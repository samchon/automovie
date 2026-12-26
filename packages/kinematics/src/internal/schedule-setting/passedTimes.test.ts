import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { momentKeys } from "../staging-opening/momentKeys";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { passedTimes } from "./passedTimes";

/** The box goes to places, each at its own moment. */
const goes = (...at: readonly (readonly [string, IAutoMovieInstantReference])[]) =>
  timeStaging(createDrive(at.map(([id, moment]) => goalOnPlace(id, moment, onBody("box"), { x: 1, y: 0, z: 1 }))));

const numberOf = ({ statements }: IAutoMovieResolvedStaging, id: string): number => statements.find(({ address }) => address.path[0] === id)!.from;

describe("What has passed, in the numbers of another reading", (): void => {
  test("a moment has the second at which it came, and one that is new has none", (): void => {
    const { staging, schedule: { seconds } } = goes(["last", atMoment("half", 0.5)]);
    const next = goes(["first", atMoment("half", 0.25)], ["last", atMoment("half", 0.5)]).staging;
    const passed: ReadonlyMap<string, number> = new Map(
      momentKeys(staging).flatMap((key, moment): readonly (readonly [string, number])[] => (seconds[moment]! <= 2.5 ? [[key, seconds[moment]!]] : [])),
    );
    const curved: ReadonlyMap<string, number> = new Map();
    const { past } = passedTimes(next, { by: "event", second: 2.5, passed, curved });
    assert.ok(past);
    assert.equal(past.seconds[numberOf(next, "last")], 2.5);
    const come: readonly number[] = [...past.seconds.keys()].filter((moment) => past.seconds[moment]! >= 0);
    assert.ok(!come.includes(numberOf(next, "first")));
    assert.equal(passedTimes(next, { by: null, second: 0, passed, curved }).past, null);
  });
});
