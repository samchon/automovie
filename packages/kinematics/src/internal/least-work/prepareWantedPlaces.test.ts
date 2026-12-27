import type { IAutoMovieResolvedStaging, IAutoMovieStagingAddition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { standCurve } from "../curve-writing/standCurve";
import { numberFrames } from "../frame-reading/numberFrames";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { prepareWantedPlaces } from "./prepareWantedPlaces";

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** An addition that moves the root of some bodies. */
const adds = (id: string, ...bodies: readonly string[]): IAutoMovieStagingAddition => ({
  type: "addition", id, during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment("begin"), value: 1 }] } },
  on: bodies.map((body) => ({ type: "frame", frame: onBody(body), in: TRIAL_WORLD, move: { x: 0, y: 0.1, z: 0 } })),
});

const [FIRST, SECOND, THIRD]: readonly [number, number, number] = [2, 3, 4];

/** Two bodies. The first addition moves one of them, the second one both and the third one the other. */
function createStaging(): IAutoMovieResolvedStaging {
  return acceptStaged(readStaged({
    ...TRIAL_SETTING, id: "sways", end: atMoment("end"),
    bodies: ["arm", "leg"].map((id) => placeBody(id, createRowRig(id, ["low"]))),
    statements: [momentAt("begin", 0), momentAt("end", 1), adds("first", "arm"), adds("second", "leg", "arm"), adds("third", "leg")],
  }));
}

function wantOf(statement: number, target: number, x: number): IWanted {
  return { statement, target, place: standCurve("place", [x, 0, 0], { start: 0, end: 1 }), attitude: null };
}

test("a frame that several additions move is wanted at one place, whoever of them states it", (): void => {
  const staging = createStaging();
  const [arm, leg] = [wantOf(FIRST, 0, 1), wantOf(SECOND, 0, 2)];
  const wantedOf = prepareWantedPlaces({ staging, wanted: [arm, leg] });
  assert.equal(wantedOf(FIRST, 0), arm);
  assert.equal(wantedOf(SECOND, 0), leg);
  // The arm is the other target of the second one, and the leg the only one of the third.
  assert.deepEqual(wantedOf(SECOND, 1), { ...arm, statement: SECOND, target: 1 });
  assert.deepEqual(wantedOf(THIRD, 0), { ...leg, statement: THIRD, target: 0 });
});

test("one frame number serves repeated declarations without reading their transforms again", () => {
  const staging = createStaging();
  const frame = staging.statements[FIRST]!.frames[0]!;
  assert.ok(frame.type === "fixed");
  let reads = 0;
  const counted = { ...frame, get transform() { ++reads; return frame.transform; } };
  const number = numberFrames();
  const first = number(counted);
  assert.equal(number({ ...frame, transform: { ...frame.transform, position: { ...frame.transform.position, x: -0 } } }), first);
  const before = reads;
  for (let i = 0; i < 8; ++i) assert.equal(number(counted), first);
  assert.equal(reads, before);
  assert.ok(before > 0);
  assert.notEqual(number({ ...frame, site: frame.site + 1 }), first);
  const measured = {
    ...staging,
    statements: staging.statements.map((one, i) => i === FIRST ? { ...one, frames: [counted, ...one.frames.slice(1)] } : one),
  };
  const arm = wantOf(FIRST, 0, 1);
  const wanted = prepareWantedPlaces({ staging: measured, wanted: [arm] });
  assert.deepEqual(wanted(SECOND, 1), { ...arm, statement: SECOND, target: 1 });
  const once = reads;
  for (let i = 0; i < 8; ++i) assert.equal(wanted(SECOND, 1)?.place, arm.place);
  assert.equal(reads, once);
});

test("a later statement hands no place to an earlier one, and what moves no frame has none", (): void => {
  const staging = createStaging();
  const wantedOf = prepareWantedPlaces({ staging, wanted: [wantOf(THIRD, 0, 1)] });
  assert.equal(wantedOf(SECOND, 0), null);
  assert.equal(wantedOf(FIRST, 0), null);
  assert.equal(wantedOf(0, 0), null);
  assert.equal(prepareWantedPlaces({ staging, wanted: [] })(THIRD, 0), null);
});
