import type { IAutoMovieResolvedStaging, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsHolderReading } from "./AutoMovieKinematicsHolderReading";

describe("Who holds a body", (): void => {
  const read = (declared: IAutoMovieStaging): readonly [staging: IAutoMovieResolvedStaging, held: readonly AutoMovieKinematicsHolderReading.IHeld[]] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return [staging, acceptStaged(AutoMovieKinematicsHolderReading.read({ staging, schedule: cutStaged(staging, 4) }))];
  };

  test("a thing that is taken changes its holder, and never holds who took it", (): void => {
    const [staging, held] = read(PERSON_LIFTS_STAGING);
    const names = held.filter((one) => one.body === 2).map((one) => staging.statements[one.holder]?.address.path.at(-1) ?? null);
    assert.equal(names[0], "crate-rests");
    assert.equal(names.at(-1), "holds");
    const holds: number = staging.statements.findIndex((one) => one.address.path.at(-1) === "holds");
    assert.ok(held.every((one) => one.body !== 1 || one.holder !== holds));
  });

  test("a body on several contacts is curved in the world", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const [, held] = read(declared);
      const mine = held.filter((one) => one.body === 1);
      assert.ok(mine.length > 0 && mine.every((one) => one.holder === -1 && one.relations.length >= 2));
    }
  });
});
