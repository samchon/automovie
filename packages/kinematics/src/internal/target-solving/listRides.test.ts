import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IRootSection } from "../root-carrying/IRootSection";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { listRides } from "./listRides";

/** An arm of 0.5 m along Z that turns about Y, and a block that hangs below its tip and may turn there. */
const HANGS: IAutoMovieRigidTransform = { ...TRIAL_ORIGIN, position: { x: 0, y: -0.04, z: 0.5 } };
const OPEN = { type: "open" } as const;
const { staging, pose, numbers } = stateBodies({
  bodies: [
    { rig: createReachRig("arm", ["y"], 0.5, 0), fixed: true },
    { rig: createBlockRig({ id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, sites: [] }), place: HANGS },
  ],
  statements: [meetAt("holds", spanOf(atMoment("start"), atMoment("last")), onBody("arm", "tip"), onBody("block"), { hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN }, lead: 1 })],
});
const HELD: IRootSection = { body: 1, interval: { start: 0, end: 1 }, holder: numbers.get("holds")!, depth: 1, by: "rest" };
/** The arm turned by some degrees and the block at a place, as a target at a second leads the block there. */
const target = (second: number, turn: number, root: IAutoMovieRigidTransform) => ({
  second, laid: [{ body: 1, root: true, coordinates: new Int32Array() }],
  knot: { second, asked: [], parts: [], pose: { bodies: pose.bodies.map((one) => (one.body === 0 ? { ...one, values: Float64Array.of(turn) } : { ...one, root })) } },
});
const list = (section: IRootSection, targets: readonly ReturnType<typeof target>[]): readonly IRootSection[] =>
  listRides({ passes: { sweepTree: AutoMovieKinematicsTreeSweep.sweep }, staging }, [section], targets);
const TURNED: IAutoMovieRigidTransform = { position: { x: 0.5, y: -0.04, z: 0 }, rotation: turnBy("y", 90) };

test("a body rides while it hangs on its bearer as it did at first", (): void => {
  assert.deepEqual(list(HELD, [target(0, 0, HANGS), target(0.5, 90, TURNED), target(1, 0, HANGS)]), [HELD]);
});

test("a body that one target moves or turns on its bearer has a way of its own over all of the hold", (): void => {
  const moved: IAutoMovieRigidTransform = { ...TURNED, position: { ...TURNED.position, y: -0.03 } };
  for (const root of [moved, { ...TURNED, rotation: turnBy("y", 80) }])
    assert.deepEqual(list(HELD, [target(0, 0, HANGS), target(0.5, 90, root), target(1, 0, HANGS)]), []);
});

test("nothing rides that no moving link bears or whose first place on it is not known", (): void => {
  const targets = [target(0, 0, HANGS), target(0.5, 90, TURNED)];
  for (const section of [{ ...HELD, holder: -1 }, { ...HELD, by: "base" as const }, { ...HELD, by: HELD.holder }])
    assert.deepEqual(list(section, targets), []);
  assert.deepEqual(list(HELD, targets.slice(1)), []);
  assert.deepEqual(list(HELD, targets.slice(0, 1)), []);
});
