import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import type { IReading } from "./IReading";
import { createReading } from "./createReading";
import { listStatements } from "./listStatements";
import { recallDecisions } from "./recallDecisions";
import { recallParts } from "./recallParts";

/** A contact from 0.5 to 3.5 s with exclusions of these seconds, in a staging of two blocks. */
function cutAt(spans: readonly (readonly [number, number])[]): IAutoMovieStaging {
  const block = (id: string, x: number) => placeBody(
    id,
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
    { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
    true,
  );
  return {
    ...TRIAL_SETTING, id: "parts", end: atMoment("last"), bodies: [block("floor", 0), block("foot", 1)],
    statements: [
      momentAt("first", 0), momentAt("last", 4), momentAt("down", 0.5), momentAt("up", 3.5),
      ...spans.flatMap(([from, to], index) => [momentAt(`off${index}`, from), momentAt(`on${index}`, to)]),
      {
        ...meetAt("stands", spanOf(atMoment("down"), atMoment("up")), onBody("floor"), onBody("foot")),
        except: spans.map((_, index) => ({ type: "interval" as const, from: atMoment(`off${index}`), to: atMoment(`on${index}`) })),
      },
    ],
  };
}

/** Read a staging once, then recall the parts of its relation into a new reading of its text, as a later question does. */
function recalled(spans: readonly (readonly [number, number])[]) {
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(cutAt(spans)));
  const reading: IReading = createReading(
    "test",
    staging.staging,
    Object.fromEntries(staging.bodies.map(({ id, rig }) => [id, rig])),
    recallDecisions(staging),
    true,
  );
  listStatements(reading, staging.staging.statements, ["statements"]);
  for (let index: number = reading.moments.length; index < staging.moments.length; ++index)
    reading.moments.push(staging.moments[index]!);
  for (const duration of staging.durations) reading.durations.push(duration);
  recallParts(reading, staging);
  return reading.entries
    .filter(({ node }) => node.type === "relation")
    .map(({ part }) => [part!.from, part!.to, part!.empty]);
}

describe("The recalled parts of a relation with exclusions", (): void => {
  test("say by which exclusion each of them begins and ends", (): void => {
    // Two exclusions leave three times: before the first, between both and after the second.
    assert.deepEqual(recalled([[1, 1.5], [2, 2.5]]), [[null, 0, false], [0, 1, false], [1, null, false]]);
    // Two that overlap count as one time, which the first begins and the second ends.
    assert.deepEqual(recalled([[1, 1.75], [1.5, 2]]), [[null, 0, false], [1, null, false]]);
  });

  test("begin at the end of an exclusion that covers the begin of the relation", (): void => {
    assert.deepEqual(recalled([[0.5, 1]]), [[0, null, false]]);
  });
});
