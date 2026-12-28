import type { IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { placeRests } from "./placeRests";

/** Number of the relation behind the four statements of the drive. */
const RELATION = 4;

/** A crate that begins to stand on the cart at half of the time. */
const stands = (hold: NonNullable<Parameters<typeof meetAt>[4]>["hold"]): IAutoMovieStaging =>
  createDrive([meetAt("stands", spanOf(atMoment("half"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under"), { hold })]);

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ reason }) => reason)));
  return result.value;
};

const moveOf = (timed: ITimed): IMovement =>
  valueOf(playMovement(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }));

/** Four steps, of which the last ones play the crate from half of the time on and the first ones its begin. */
const inSteps = (timed: ITimed, late: number, look: () => void = () => {}): ITimed => {
  const { from, to } = timed.staging.statements[RELATION]!;
  const begin: number = timed.schedule.seconds.indexOf(0);
  return {
    ...timed,
    steps: [0, 1, 2, 3].map((step) => ({
      runs: [],
      after: Int32Array.from({ length: step }, (_, before) => before),
      get stretches() {
        look();
        return [step < 4 - late ? { body: 1, from: begin, to: begin } : { body: 1, from, to }];
      },
    })),
  };
};

test("a relation is looked for in the steps before only by the step in which it begins", (): void => {
  withTimed(stands({}), (timed) => {
    let looks = 0;
    const cut = inSteps(timed, 1, () => ++looks);
    const movement = moveOf(timed);
    const seen = [0, 1, 2, 3].map((step) => {
      looks = 0;
      assert.equal(valueOf(placeRests(cut, movement, step)), cut);
      return looks;
    });
    // Asking from the first step on each time takes 4 looks for each of the 4 steps.
    assert.deepEqual(seen, [1, 1, 1, 4]);
  });
});

test("the first of two steps that play a relation gives its site a turn, and the later one leaves it", (): void => {
  const drive = stands({});
  const staging: IAutoMovieStaging = {
    ...drive,
    // The site under the crate fits at each quarter of a turn, and the crate stands one quarter off.
    bodies: drive.bodies.map((body) => body.id !== "crate" || body.rig?.type !== "rig" ? body : placeBody(
      "crate",
      { ...body.rig, sites: body.rig.sites!.map((site) => ({ ...site, turns: { about: { x: 0, y: 1, z: 0 }, count: 4 } })) },
      { place: { position: { x: 0.02, y: 0.2, z: 0 }, rotation: turnBy("y", 90) } },
    )),
  };
  withTimed(staging, (timed) => {
    const cut = inSteps(timed, 2);
    const movement = moveOf(timed);
    const turned = [0, 1, 2, 3].map((step) => valueOf(placeRests(cut, movement, step)).staging.statements[RELATION] !== cut.staging.statements[RELATION]);
    assert.deepEqual(turned, [false, false, true, false]);
  });
});

test("a direction that rests is held in its step, and every other statement stays as it is", (): void => {
  withTimed(stands({ x: { type: "rested" }, z: { type: "rested" } }), (timed) => {
    const cut = inSteps(timed, 1);
    const movement = moveOf(timed);
    const kinds = [2, 3].map((step) => {
      const { statements } = valueOf(placeRests(cut, movement, step)).staging;
      cut.staging.statements.forEach((one, number) => {
        if (number !== RELATION) assert.equal(statements[number], one);
      });
      const { statement } = statements[RELATION]!;
      assert.ok(statement.type === "relation");
      return [statement.hold?.x?.type, statement.hold?.z?.type];
    });
    assert.deepEqual(kinds, [["rested", "rested"], ["held", "held"]]);
  });
});
