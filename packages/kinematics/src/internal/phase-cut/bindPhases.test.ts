import type { IAutoMovieResolvedStaging, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { settleMoments } from "../schedule-setting/settleMoments";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { bindPhases } from "./bindPhases";

/** A thing that one body holds from the first second on, with a share of its load. */
function createStaging(share: number): IAutoMovieResolvedStaging {
  const holds: IAutoMovieStagingRelation = {
    type: "relation", id: "holds", meet: "frames", during: spanOf(atMoment("takes"), atMoment("end")),
    a: onBody("arm"), b: onBody("thing"), hold: {}, load: { type: "share", share },
  };
  return acceptStaged(readStaged({
    ...TRIAL_SETTING, id: "holds", end: atMoment("end"),
    bodies: ["arm", "thing"].map((id) => placeBody(id, createRowRig(id, []), {}, id === "arm")),
    statements: [momentAt("begin", 0), momentAt("takes", 1), momentAt("end", 3), holds],
  }));
}

/** The second of each moment, as the times of the staging give them. */
function timeSeconds({ staging }: IAutoMovieResolvedStaging): Float64Array {
  return timeStaging(staging).schedule.seconds;
}

test("equal seconds of equal statements are cut once, and whatever changes one of both is cut again", (): void => {
  const staging = createStaging(1);
  const seconds: Float64Array = timeSeconds(staging);
  let count: number = 0;
  const cut = bindPhases((props) => {
    ++count;
    return AutoMovieKinematicsPhaseCut.cut(props);
  });
  // Each setting of the times writes its staging and its seconds anew.
  const ask = (of: IAutoMovieResolvedStaging, at: Float64Array) =>
    cut({ staging: settleMoments(of, at, () => true), seconds: at.slice(), missed: [] });
  const first = ask(staging, seconds);
  assert.equal(ask(staging, seconds), first);
  assert.equal(count, 1);
  const later: Float64Array = seconds.map((second) => (second === 1 ? 2 : second));
  assert.notDeepEqual(ask(staging, later).value.phases, first.value.phases);
  assert.equal(count, 2);
  // Only the last cut is kept, and it equals the first one.
  assert.deepEqual(ask(staging, seconds), first);
  assert.equal(count, 3);
  const { statements } = staging;
  ask({ ...staging, statements: statements.map((one) => (one.statement.type === "relation" ? { ...one, to: one.from } : one)) }, seconds);
  assert.equal(count, 4);
});
