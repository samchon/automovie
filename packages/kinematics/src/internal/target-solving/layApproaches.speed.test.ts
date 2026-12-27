import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

/** A box that goes 1 m along Z in half a second and arrives turned by 5 degrees about Y, with a turning speed there. */
const arrive = (turning: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "arrives", end: atMoment("end"), gravity: { x: 0, y: 0, z: 0 },
  bodies: [placeBody("box", createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("there", 0.5), momentAt("end", 1),
    {
      type: "goal", id: "turned", when: { type: "moment", at: atMoment("there") }, approach: { from: atMoment("begin") },
      aim: {
        type: "frame", frame: onBody("box"), velocity: { angular: { x: 0, y: turning, z: 0 } }, turnTolerance: 1,
        in: { type: "offset", from: TRIAL_WORLD, by: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 }, rotation: turnBy("y", 5) } },
      },
    },
  ],
});

test.each([
  // A movement that only goes forward turns at its end by less than three times its mean speed of 10 degrees per second.
  { name: "below", turning: 25, isMet: true },
  { name: "above", turning: 60, isMet: false },
])("a turning speed $name what a way forward gains is judged by the wish that it misses", ({ turning, isMet }): void => {
  const staging: IAutoMovieStaging = arrive(turning);
  withTimed(staging, (timed): void => {
    const told: IPasses.IFinding[] = [];
    const first: IMovement = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
    leadTargets({ ...timed, passes: { ...timed.passes, tell: (finding) => { told.push(finding); } } }, first, 0);
    assert.deepEqual(told.map(({ kind, severity }) => [kind, severity]), isMet ? [] : [["missed", "warning"]], JSON.stringify(told));
  });
  const { violations, detail } = playRounds(staging);
  assert.equal(violations.length > 0, !isMet, detail);
});
