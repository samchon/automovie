import type { IAutoMovieRigAxis, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import { playSteps } from "./playSteps";

/** A slide and a hinge, each asked to go so far in 4 s that it passes its speed in the middle. */
const MEMBERS: readonly (Pick<IAutoMovieRigAxis, "motion" | "speed"> & { readonly id: string; readonly to: number })[] = [
  { id: "drawer", motion: "slide", speed: 1, to: 4 },
  { id: "gate", motion: "turn", speed: 30, to: 120 },
];

/** The second at which the leg ends, in the middle of what both miss. */
const END: number = 2;

const STAGE: IAutoMovieStaging = {
  ...TRIAL_SETTING, id: "leg", end: atMoment("end"),
  bodies: MEMBERS.map(({ id, motion, speed, to }) => placeBody(id, {
    type: "rig", id,
    materials: [],
    links: [{ id: "mount", mass: null, solids: [] }, { id: "member", mass: null, solids: [] }],
    joints: [{
      id: "joint", parent: "mount", child: "member", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "way", motion, direction: { x: 0, y: 1, z: 0 }, range: { least: -to, most: to }, rest: 0, speed }] },
    }],
  }, {}, true)),
  statements: [
    momentAt("begin", 0), momentAt("end", 4),
    ...MEMBERS.flatMap(({ id, to }) => [
      goalOnValue({ id: `${id}-stands`, at: atMoment("begin"), body: id, of: "joint", axis: "way", value: 0, spread: 0 }),
      goalOnValue({ id: `${id}-goes`, at: atMoment("end"), body: id, of: "joint", axis: "way", value: to, spread: 0 }),
    ]),
  ],
};

test("a leg of several steps is checked once behind them, up to its end and from the last look on", (): void => {
  withTimed(STAGE, (timed): void => {
    const looks: { readonly end: number; readonly again: boolean }[] = [];
    let behind: number = 0;
    const checkBase: IPasses["checkBase"] = (unit, props) => {
      looks.push({ end: props.interval.end, again: props.last !== null });
      return timed.passes.checkBase(unit, props);
    };
    const played = playSteps({ ...timed, passes: { ...timed.passes, checkBase } }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null, {
      open: () => ({ moment: 0, bodies: new Set(MEMBERS.keys()), state: null, finished: null, loose: [] }),
      ends: () => {
        behind = looks.length;
        return END;
      },
    });
    assert.ok(played.type === "played");
    assert.equal(timed.steps.length, MEMBERS.length);
    assert.deepEqual(looks.slice(behind), [{ end: END, again: true }]);

    // Each member passes its speed up to the end of the leg, and nothing is told of the time behind it.
    const { violations } = played.checked;
    assert.deepEqual(violations.map(({ of }) => of.type === "limit" && [of.body, of.field]), MEMBERS.map(({ id }) => [id, "speed"]));
    assert.ok(violations.every(({ interval: { start, end } }) => start > 0 && start < END && end === END), JSON.stringify(violations.map(({ interval }) => interval)));
  });
});
