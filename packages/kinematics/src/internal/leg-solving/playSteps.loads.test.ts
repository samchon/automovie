import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { playSteps } from "./playSteps";

const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
/** The same block with a cord of 1 kg that hangs under it. */
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.of(0, -0.1, 0, 0, -0.35, 0, 0, -0.6, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
  }],
};

/** How many steps were finished whenever the end of the work was asked for, as three blocks stay where they are, the last with a cord. */
function trace(rig: IAutoMovieRig) {
  const ids = ["first", "second", "third"] as const;
  const at = (x: number) => ({ position: { x, y: 2, z: 0 }, rotation: TRIAL_ORIGIN.rotation });
  return withTimed({
    ...TRIAL_SETTING, id: "hangs", end: atMoment("end"),
    bodies: ids.map((id, index) => ({
      ...placeBody(id, id === "third" ? rig : BLOCK, { place: at(index) }), ...(id === "third" && rig !== BLOCK ? { simulates: ["line"] } : {}),
    })),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...ids.map((id, index): IAutoMovieStagingStatement => baseOf(`${id}-stays`, id, spanOf(atMoment("begin"), atMoment("end")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: at(index) }] },
      })),
    ],
  }, (timed) => {
    const finished: number[] = [];
    const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null, {
      open: () => ({ moment: 0, bodies: new Set(ids.keys()), state: null, finished: null, loose: [] }),
      ends: ({ done }) => {
        finished.push(done.size);
        return timed.schedule.seconds[1]!;
      },
    });
    assert.equal(played.type, "played");
    // What runs a cord may be a step of its own, so the steps count as they were played.
    const { steps } = played.timed;
    return { finished, played, count: steps.length, hangs: steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 2)) };
  });
}

test("a cord that pulls more than its block has counted brings no step before that block again", (): void => {
  const { finished, played, count, hangs } = trace(HANGER);
  assert.ok(hangs > 0 && count > 2, `${hangs} of ${count}`);
  const upTo = (from: number): readonly number[] => Array.from({ length: count + 1 - from }, (_, index) => from + index);
  assert.deepEqual(finished, [...upTo(0), ...upTo(hangs)]);
  // The block has counted its cord the second time.
  assert.ok(played.rounds.every(({ work }) => work !== "load"), JSON.stringify(played.rounds));
  assert.equal(played.loose.length, 1);
  // Without a cord nothing is played again.
  const plain = trace(BLOCK);
  assert.deepEqual(plain.finished, Array.from({ length: plain.count + 1 }, (_, index) => index));
});
