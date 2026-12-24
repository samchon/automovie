import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import { silenceStatements } from "./silenceStatements";

/** Numbers of the way of the cart and of its evasion. */
const [DRIVES, EVADES]: readonly [number, number] = [3, 4];

/** The box goes to the cart while that one steps aside from its way. */
const stage = (): IAutoMovieResolvedStaging =>
  withTimed(
    createDrive([
      goalOnPlace("evades", atMoment("half"), onBody("cart"), {
        x: 1,
        y: 0,
        z: 2,
      }),
      goalOnPlace("reaches", atMoment("half"), onBody("box"), {
        x: 0,
        y: 0,
        z: 0,
      }),
    ]),
    ({ staging }) => staging,
  );

describe("A staging without some of its statements", (): void => {
  test("they ask for nothing, and every other one keeps its number and its moments", (): void => {
    const staging = stage();
    const silent = silenceStatements(staging, new Set([EVADES]));
    assert.deepEqual(
      silent.statements.map(({ statement }) => statement.type),
      ["instant", "instant", "instant", "path", "instant", "goal"],
    );
    const [before, after] = [staging, silent].map(
      ({ statements }) => statements[EVADES]!,
    );
    assert.deepEqual([after!.from, after!.to], [before!.from, before!.to]);
    assert.equal(silent.statements[DRIVES], staging.statements[DRIVES]);
    assert.equal(silent.moments, staging.moments);
  });

  test("without any of them it is the same staging", (): void => {
    const staging = stage();
    assert.equal(silenceStatements(staging, new Set()), staging);
  });
});
