import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { prepareRoots } from "./prepareRoots";
import { rootSections } from "./rootSections";

/** A box that the world holds up to `mid` and nothing behind it. */
const timed: ITimed = timeStaging({
  ...TRIAL_SETTING, id: "roots", end: atMoment("end"),
  bodies: [placeBody("box", createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {})],
  statements: [
    momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 2),
    { type: "relation", id: "holds", during: spanOf(atMoment("begin"), atMoment("mid")), meet: "frames", a: TRIAL_WORLD, b: onBody("box") },
  ],
});

/** What a reader finds who knows of nothing prepared. */
const foundIn = (one: ITimed): ReturnType<typeof rootSections> => rootSections({ ...one, roots: undefined }, true);

test("what gives a root its place is told once, and again for each other form of the staging", (): void => {
  const sections = rootSections(timed, true);
  assert.deepEqual(sections, foundIn(timed));
  assert.equal(sections.length, 2);
  // Another list of steps or findings changes no root.
  assert.equal(rootSections({ ...timed, steps: [], told: [] }, true), sections);
  assert.equal(prepareRoots(timed), timed);

  const { staging, schedule, holders } = timed;
  const fixed: IAutoMovieResolvedStaging = { ...staging, bodies: staging.bodies.map((one) => ({ ...one, fixed: true })) };
  const forms: readonly ITimed[] = [
    { ...timed, staging: fixed },
    { ...timed, holders: holders.map((one) => ({ ...one, relations: new Int32Array() })) },
    { ...timed, schedule: { ...schedule, phases: schedule.phases.map(({ interval: { start, end }, ...one }) => ({ ...one, interval: { start: 2 * start, end: 2 * end } })) } },
  ];
  for (const form of forms) {
    assert.deepEqual(rootSections(form, true), foundIn(form));
    assert.notDeepEqual(rootSections(form, true), sections);
    const prepared: ITimed = prepareRoots(form);
    assert.equal(rootSections(prepared, true), rootSections(prepared, true));
    assert.deepEqual(rootSections(prepared, true), foundIn(form));
  }
});
