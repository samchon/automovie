import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieResolvedOrder, IAutoMovieResolvedReads, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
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
import { bindOrder } from "./bindOrder";

type IProps = AutoMovieKinematicsSolveOrder.IProps;

/** Numbers of the two statements that ask something. */
const [BENDS, HOLDS]: readonly [number, number] = [2, 3];

/** An arm of one hinge that bends, and a load that it holds whole, in some order of the bodies. */
function createStaging(ids: readonly ("arm" | "load")[]): Pick<IProps, "staging" | "reads"> {
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    ...TRIAL_SETTING, id: "holds", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, createRowRig(id, id === "arm" ? ["low"] : []), {}, id === "arm")),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      goalOnValue({ id: "bends", at: atMoment("end"), body: "arm", of: "low", axis: "turn", value: 20, spread: 0 }),
      { type: "relation", id: "holds", meet: "frames", during: spanOf(atMoment("begin")), a: onBody("arm"), b: onBody("load"), hold: {} },
    ],
  }));
  return { staging, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })) };
}

const order = (bound: ReturnType<typeof bindOrder>) => (props: IProps): IAutoMovieResolvedOrder => acceptStaged(bound(props));

test("a set of statements is ordered once for one staging, however many seconds ask and wherever its bodies start", (): void => {
  const { staging, reads } = createStaging(["arm", "load"]);
  let count: number = 0;
  const counted: IAutoMovieResolvedReads = { ...reads, get statements() {
    ++count;
    return reads.statements;
  } };
  const read = order(bindOrder());
  const ask = (of: IAutoMovieResolvedStaging): IAutoMovieResolvedOrder =>
    read({ staging: of, reads: counted, active: Int32Array.of(BENDS, HOLDS), open: null, rows: new Int32Array(0) });
  const first: IAutoMovieResolvedOrder = ask(staging);
  const once: number = count;
  assert.ok(once > 0);
  for (let second: number = 0; second < 8; ++second)
    assert.equal(ask({ ...staging, bodies: staging.bodies.map((body) => ({ ...body, start: body.start && { ...body.start } })) }), first);
  assert.equal(count, once);
  // Other statements are another question, although these say the same.
  assert.deepEqual(ask({ ...staging, statements: [...staging.statements] }), first);
  assert.equal(count, 2 * once);
});

test("the order in which stagings and their statements are asked changes no order of solving", (): void => {
  const questions: readonly IProps[] = [createStaging(["arm", "load"]), createStaging(["load", "arm"])].flatMap((one, turned) =>
    [[BENDS], [HOLDS], [BENDS, HOLDS]].flatMap((active) => [[], [HOLDS]].flatMap((rows) =>
      [null, [{ body: turned, root: false, coordinates: Int32Array.of(0) }]].map((open): IProps =>
        ({ ...one, active: Int32Array.from(active), rows: Int32Array.from(rows), open })))));
  const { kept, fresh } = readEveryOrder(() => order(bindOrder()), questions);
  assert.deepEqual(kept, fresh);
  // The load is carried by the first body in one staging and by the second one in the other.
  const carried = kept["forward"]!.map(([answer]) => answer!.carried.map(({ body }) => body).join());
  assert.deepEqual([...new Set(carried)].sort(), ["", "0", "1"]);
});
