import type { IAutoMovieFrameReference, IAutoMovieResolvedPieces, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import type { IOutside } from "./IOutside";
import { measureInfluence } from "./measureInfluence";
import { measureOutside } from "./measureOutside";
import { writeOutside } from "./writeOutside";

const LIFE = { start: 0, end: 1 };
const [TABLE, BOX, ASIDE]: readonly [number, number, number] = [0, 1, 2];
const DURING = spanOf(atMoment("begin"), atMoment("end"));

/** A table that bears a box, and a third block that nothing binds to them. A wind blows on all three. */
function stage(more: readonly IAutoMovieStagingStatement[] = []): {
  readonly timed: ITimed;
  readonly told: readonly IPasses.IFinding[];
  readonly read: number[];
  readonly movement: { readonly pieces: readonly IAutoMovieResolvedPieces[]; readonly runs: readonly [] };
} {
  const told: IPasses.IFinding[] = [];
  const read: number[] = [0, 0, 0];
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "blown", end: atMoment("end"),
    bodies: ["table", "box", "aside"].map((id) => placeBody(id, createBlockRig({
      id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [{ id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
    }))),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "relation", id: "bears", during: DURING, a: onBody("table", "top"), b: onBody("box"), meet: "frames", hold: {} },
      { type: "influence", id: "wind", when: DURING, law: { type: "field", on: { bodies: ["table", "box", "aside"] }, in: TRIAL_WORLD, even: { x: 1, y: 0, z: 0 } } },
      ...more,
    ],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((_, body) => ({
    body, interval: LIFE, holder: -1, coordinates: [], still: new Float64Array(0),
    get place() {
      ++read[body]!;
      return standCurve("place", [body, 0, 0], LIFE);
    },
    attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
  }));
  return { timed: { ...timed, passes: { ...timed.passes, tell: (finding) => told.push(finding) } }, told, read, movement: { pieces, runs: [] } };
}

const forcesOn = ({ influences }: IOutside, body: number): readonly unknown[] => influences.forces.filter((one) => one.body === body);

test("a body is measured with what hangs together with it, and the way of any other is not read", (): void => {
  const { timed, movement, read } = stage();
  const box: IOutside = measureOutside(timed, movement, [BOX], EMPTY_OUTSIDE);
  assert.deepEqual(box.bodies, [TABLE, BOX]);
  assert.ok(forcesOn(box, TABLE).length > 0 && forcesOn(box, BOX).length > 0);
  assert.deepEqual([forcesOn(box, ASIDE).length, read[ASIDE]], [0, 0]);

  // What was measured stays when another body follows, and what hangs together is not measured again.
  const table: number = read[TABLE]!;
  const all: IOutside = measureOutside(timed, movement, [ASIDE], box);
  assert.deepEqual([all.bodies, read[TABLE]], [[TABLE, BOX, ASIDE], table]);
  for (const body of [TABLE, BOX])
    forcesOn(all, body).forEach((force, index) => assert.equal(force, forcesOn(box, body)[index]));
  assert.ok(forcesOn(all, ASIDE).length > 0);
});

test("the order in which bodies are measured changes nothing", (): void => {
  const measured = (order: readonly (readonly number[])[]): readonly unknown[] => {
    const { timed, movement } = stage();
    const answer: IOutside = order.reduce<IOutside>((known, bodies) => measureOutside(timed, movement, bodies, known), EMPTY_OUTSIDE);
    return [answer.bodies, ...[TABLE, BOX, ASIDE].map((body) => forcesOn(answer, body))];
  };
  const together = measured([[TABLE, BOX, ASIDE]]);
  for (const order of [[[BOX], [ASIDE]], [[ASIDE], [TABLE]], [[ASIDE], [BOX], [TABLE]]])
    assert.deepEqual(measured(order), together);
});

test("what is wrong with a body is told by whoever asks for it and not by its neighbour", (): void => {
  // The target of the aim comes to lie on its own origin, so nothing decides its turn.
  const beside: IAutoMovieFrameReference = { type: "offset", from: onBody("table"), by: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } };
  const toward: IAutoMovieFrameReference = { type: "between", members: [{ frame: beside, weight: 1 }, { frame: onBody("table"), weight: 1 }] };
  const aimless: IAutoMovieStagingStatement = {
    type: "influence", id: "push", when: DURING,
    law: { type: "force", at: { type: "aimed", from: onBody("table"), axis: { x: 0, y: 1, z: 0 }, toward }, in: TRIAL_WORLD, force: { x: 0, y: 1, z: 0 } },
  };
  const { timed, movement, told } = stage([aimless]);
  const box: IOutside = measureOutside(timed, movement, [BOX], EMPTY_OUTSIDE);
  assert.equal(told.length, 0);
  measureOutside(timed, movement, [TABLE], box);
  assert.ok(told.length > 0);
});

test("a force uses its measured world root only over the same interval", () => {
  const { timed, movement, read } = stage();
  const roots: NonNullable<Parameters<typeof measureInfluence>[4]> = new Map();
  const measured = measureInfluence(timed, movement, [ASIDE], LIFE, roots);
  assert.ok(measured.success && roots.has(ASIDE));
  assert.ok(measured.value.applied.length > 0);
  const before = read[ASIDE]!;
  const reused = writeOutside(timed, movement.pieces, measured.value, roots);
  assert.equal(read[ASIDE], before);
  assert.equal(reused.forces[0]!.at, roots.get(ASIDE));
  assert.deepEqual(reused, writeOutside(timed, movement.pieces, measured.value));
  assert.ok(read[ASIDE]! > before);
  const short = { pushes: [], applied: measured.value.applied.map((one) => ({
    ...one, force: standCurve("place", [1, 0, 0], { start: 0.25, end: 0.75 }),
  })) };
  const after = read[ASIDE]!;
  const placed = writeOutside(timed, movement.pieces, short, roots);
  assert.ok(read[ASIDE]! > after);
  assert.deepEqual(placed, writeOutside(timed, movement.pieces, short));
  const integration = stage();
  assert.deepEqual(measureOutside(integration.timed, integration.movement, [ASIDE], EMPTY_OUTSIDE).influences, reused);
  assert.equal(integration.read[ASIDE], before);
});

test("C54: measureOutside skips joinBodies when all staging bodies are already known", (): void => {
  const { timed, movement } = stage();
  const initial: IOutside = measureOutside(timed, movement, [TABLE, BOX, ASIDE], EMPTY_OUTSIDE);
  let relationScans: number = 0;
  const counted: ITimed = {
    ...timed,
    staging: {
      ...timed.staging,
      statements: timed.staging.statements.map((one) => new Proxy(one, {
        get(target, prop, receiver) {
          if (prop === "frames" && target.statement.type === "relation") ++relationScans;
          return Reflect.get(target, prop, receiver);
        },
      })),
    },
  };
  const again: IOutside = measureOutside(counted, movement, [ASIDE], initial);
  assert.deepEqual(again.bodies, initial.bodies);
  // joinBodies reads statement.frames on relations; skipping it yields zero relation frame reads.
  assert.equal(relationScans, 0);
});
