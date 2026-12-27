import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieResolvedStaging, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { settleMoments } from "../schedule-setting/settleMoments";
import { silenceStatements } from "../staging-opening/silenceStatements";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { bindStretches } from "./bindStretches";

type IProps = AutoMovieKinematicsStretchOrder.IProps;

/** An arm of one hinge that hands a load to a second one, which bends behind it, in some order of the bodies. */
function createStaging(ids: readonly ("giver" | "taker" | "load")[]): IAutoMovieResolvedStaging {
  const holds = (body: string, from: string, to: string): IAutoMovieStagingRelation =>
    ({ type: "relation", id: `${body}-holds`, meet: "frames", during: spanOf(atMoment(from), atMoment(to)), a: onBody(body), b: onBody("load"), hold: {} });
  return acceptStaged(readStaged({
    ...TRIAL_SETTING, id: "hands", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, createRowRig(id, id === "load" ? [] : ["low"]), {}, id !== "load")),
    statements: [
      momentAt("begin", 0), momentAt("passes", 1), momentAt("end", 3),
      holds("giver", "begin", "passes"), holds("taker", "passes", "end"),
      goalOnValue({ id: "bends", at: atMoment("end"), body: "taker", of: "low", axis: "turn", value: 20, spread: 0 }),
    ],
  }));
}

/** The question behind another setting of the times, which writes the staging and its schedule anew. */
function askAt(declared: IAutoMovieResolvedStaging, reads: IProps["reads"], passes: number): IProps {
  const seconds: Float64Array = Float64Array.from(declared.moments, ({ second }, moment) => (moment === 1 ? 3 : second === 1 ? passes : second ?? 0));
  const staging: IAutoMovieResolvedStaging = settleMoments(declared, seconds, () => true);
  return { staging, reads, open: [], schedule: acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] })) };
}

const readsOf = (staging: IAutoMovieResolvedStaging): IProps["reads"] => acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));

test("other seconds ask nothing of the rigs again, and another form of the staging does", (): void => {
  const plain: IAutoMovieResolvedStaging = createStaging(["giver", "taker", "load"]);
  let count: number = 0;
  const declared: IAutoMovieResolvedStaging = {
    ...plain,
    bodies: plain.bodies.map((body) => {
      const { rig } = body;
      return { ...body, rig: { ...rig, get coordinates() {
        ++count;
        return rig.coordinates;
      } } };
    }),
  };
  // Numbering now reads the rigs while preparing the statement reads.
  const prepared = readsOf(declared);
  assert.ok(count > 0);
  let preparations = 0;
  const reads: IProps["reads"] = {
    ...prepared,
    get ties() {
      ++preparations;
      return prepared.ties;
    },
  };
  const order = bindStretches();
  // The cut into phases reads the rigs as well, so every question is written before the reads are counted.
  const asked: IProps = askAt(declared, reads, 1);
  const others: readonly number[] = [1.5, 2, 1];
  const later: readonly IProps[] = others.map((passes) => askAt(declared, reads, passes));
  count = 0;
  preparations = 0;
  const first = acceptStaged(order(asked));
  assert.equal(count, 0);
  assert.equal(preparations, 1);
  preparations = 0;
  const kept = later.map((props) => acceptStaged(order(props)));
  assert.equal(count, 0);
  assert.equal(preparations, 0);
  assert.deepEqual(kept, others.map((passes) => acceptStaged(AutoMovieKinematicsStretchOrder.order(askAt(plain, prepared, passes)))));
  assert.deepEqual(kept.at(-1), first);

  // Without the one that takes it, the load waits for the giver alone.
  const bends: number = plain.statements.findIndex(({ address }) => address.path.at(-1) === "bends");
  const taken: number = plain.statements.findIndex(({ address }) => address.path.at(-1) === "taker-holds");
  const silent: IAutoMovieResolvedStaging = silenceStatements(declared, new Set([bends, taken]));
  const changed = readsOf(silenceStatements(plain, new Set([bends, taken])));
  const separate = askAt(silent, {
    ...changed,
    get ties() {
      ++preparations;
      return changed.ties;
    },
  }, 1);
  count = 0;
  preparations = 0;
  const alone = acceptStaged(order(separate));
  assert.equal(count, 0);
  assert.equal(preparations, 1);
  assert.notDeepEqual(alone, first);
  // The first form is still at hand.
  preparations = 0;
  assert.deepEqual(acceptStaged(order(asked)), first);
  assert.equal(preparations, 0);
  assert.equal(count, 0);
});

test("the order in which stagings and their times are asked changes no order of the stretches", (): void => {
  const questions: readonly IProps[] = ([["giver", "taker", "load"], ["load", "taker", "giver"]] as const).flatMap((ids) => {
    const staging: IAutoMovieResolvedStaging = createStaging(ids);
    const reads: IProps["reads"] = readsOf(staging);
    return [1, 2].map((passes) => askAt(staging, reads, passes));
  });
  const { kept, fresh } = readEveryOrder(() => bindStretches(), questions);
  assert.deepEqual(kept, fresh);
});
