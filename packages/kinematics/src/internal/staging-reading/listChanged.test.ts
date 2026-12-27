import type { IAutoMovieResolvedReads, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { liftStage } from "../test/trial/liftStage";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { findReads } from "./findReads";

const plain = liftStage({ way: 0, clear: 0, lands: false });
const contact = (rest: Pick<IAutoMovieStagingRelation, "lead">): IAutoMovieStagingRelation =>
  meetAt("contact", spanOf(atMoment("lands"), atMoment("end")), {
    type: "offset", from: onBody("ground", "floor"), by: TRIAL_ORIGIN,
  }, onBody("gantry", "face"), rest);

for (const [name, rest, changed] of [
  ["a ground that only bears moves for no contact on it", {}, ["gantry"]],
  ["a contact that says itself who leads changes both", { lead: 0 }, ["ground", "gantry"]],
] as const)
  test(name, (): void =>
    withTimed({ ...plain, statements: [...plain.statements, contact(rest)] }, ({ staging }): void => {
      const { changes }: IAutoMovieResolvedReads.IStatement = findReads(staging).statements.at(-1)!;
      assert.deepEqual(Array.from(changes, (body) => staging.bodies[body]!.id), changed);
    }));
