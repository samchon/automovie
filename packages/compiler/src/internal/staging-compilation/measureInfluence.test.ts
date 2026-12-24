import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingInfluenceLaw,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { lineCurve } from "./lineCurve";
import { measureInfluence } from "./measureInfluence";
import { readLaws } from "./readLaws";
import { standCurve } from "./standCurve";

const LIFE = { start: 0, end: 4 };
const TABLE: IAutoMovieRig = createBlockRig({
  id: "table", half: { x: 0.5, y: 0.1, z: 0.5 }, mass: 20, sites: [{ id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
});
const BOX: IAutoMovieRig = createBlockRig({
  id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [{ id: "side", frame: { position: { x: 0.1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
});

/** A table that stands, and a box that goes along X by a metre in each second. */
function stage(statements: readonly IAutoMovieStagingStatement[]): { readonly timed: ITimed; readonly pieces: readonly IAutoMovieResolvedPieces[] } {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "blown", end: atMoment("4"),
    bodies: [placeBody("table", TABLE, {}, true), placeBody("box", BOX)],
    statements: [...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)), ...statements],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((_, body) => ({
    body, interval: LIFE, holder: -1, coordinates: [], still: new Float64Array(0),
    place: body === 0 ? standCurve("place", [0, 0, 0], LIFE) : lineCurve("place", 0, 4, [0, 1, 0], [4, 1, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
  }));
  return { timed, pieces };
}
const act = (id: string, law: IAutoMovieStagingInfluenceLaw, from: string = "0", to: string = "4"): IAutoMovieStagingStatement => ({
  type: "influence", id, location: TRIAL_LOCATION, when: spanOf(atMoment(from), atMoment(to)), law,
});
/** The table bears the box from the first to the third second. */
const BEARS: IAutoMovieStagingStatement = {
  type: "relation", id: "bears", location: TRIAL_LOCATION, during: spanOf(atMoment("1"), atMoment("3")), a: onBody("table", "top"), b: onBody("box", "side"), meet: "frames",
};
function laws(statements: readonly IAutoMovieStagingStatement[], owns: (body: number) => boolean = () => true): {
  readonly laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[];
  readonly findings: readonly IPasses.IFinding[];
} {
  const findings: IPasses.IFinding[] = [];
  const read = readLaws({ ...stage(statements), bodies: [0, 1], owns, interval: LIFE, tell: (finding) => findings.push(finding) });
  return { laws: read, findings };
}
function readAt(curve: IAutoMovieStagedCurve, second: number): readonly number[] {
  const values: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", values);
  return Array.from(values);
}

describe("Influences on bodies whose movement is known", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test("a frame stays on a link that physics moves and is followed on any other", (): void => {
    const push = act("push", { type: "force", at: onBody("box", "side"), in: onBody("table"), force: { x: 1, y: 0, z: 0 } }, "1", "3");
    const { laws: [law], findings } = laws([push], (body) => body === 1);
    assert.deepEqual(findings, []);
    assert.ok(law?.type === "force" && law.at.type === "link" && law.in.type === "moves");
    assert.deepEqual([law.at.body, law.at.at.position, law.during, law.size], [1, { x: 0.1, y: 0, z: 0 }, { start: 1, end: 3 }, null]);
    // What stands is one piece.
    assert.deepEqual([law.in.move.place.times.length, law.in.move.attitude.times.length], [2, 2]);
    assert.deepEqual(laws([push], (body) => body === 0).laws, []);
  });

  test("what a body carries is reached as long as it is carried", (): void => {
    const field = (carried: boolean) => act("pull", { type: "field", on: { bodies: ["table"], carried }, in: TRIAL_WORLD, even: { x: 0, y: -1, z: 0 } });
    const reached = (carried: boolean) =>
      laws([BEARS, field(carried)]).laws.map((law) => (law.type === "field" ? [law.on, law.during] : null));
    assert.deepEqual(reached(false), [[[0], LIFE]]);
    assert.deepEqual(reached(true), [[[0], { start: 0, end: 1 }], [[0, 1], { start: 1, end: 3 }], [[0], { start: 3, end: 4 }]]);
  });

  test("what cannot be followed is told where it is written", (): void => {
    const strut = act("strut", { type: "tie", a: onBody("table"), b: onBody("box"), length: 1, stretch: null });
    const nowhere = act("nowhere", { type: "force", at: TRIAL_WORLD, in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } });
    const { laws: read, findings } = laws([strut, nowhere]);
    assert.deepEqual(read, []);
    assert.deepEqual(findings.map(({ kind, segments }) => [kind, segments]), [
      ["uncalculated", ["statements", 5, "law"]],
      ["unsupported", ["statements", 6, "law", "at"]],
    ]);
  });

  test("an even field and a force beside the centre give force and moment on the link", (): void => {
    const { timed, pieces } = stage([
      act("pull", { type: "field", on: { bodies: ["box"] }, in: TRIAL_WORLD, even: { x: 0, y: -3, z: 0 } }),
      act("push", { type: "force", at: onBody("box", "side"), in: TRIAL_WORLD, force: { x: 0, y: 5, z: 0 } }, "1", "3"),
    ]);
    const answer = measureInfluence(timed, pieces, [0, 1], LIFE);
    assert.ok(answer.success);
    const [weight, mass] = [2 * 9.80665, 2];
    const most: number = (weight * distance) / Math.sqrt(3 * 0.1 ** 2);
    const at = (statement: number) => answer.value.applied.filter((one) => one.statement === statement && one.body === 1);
    assert.deepEqual([at(5).length, at(6).length], [1, 1]);
    assert.equal(answer.value.applied.some(({ body }) => body === 0), false);
    for (const second of [0.5, 2, 3.5]) readAt(at(5)[0]!.force, second).forEach((value, axis) => near(value, axis === 1 ? -3 * mass : 0, most, `field ${axis} at ${second} s`));
    readAt(at(6)[0]!.force, 2).forEach((value, axis) => near(value, axis === 1 ? 5 : 0, most, `force ${axis}`));
    readAt(at(6)[0]!.moment, 2).forEach((value, axis) => near(value, axis === 2 ? 0.5 : 0, most, `moment ${axis}`));
  });

  test("bodies that nothing reaches are not looked at", (): void => {
    const { timed } = stage([]);
    const answer = measureInfluence(timed, [], [0, 1], LIFE);
    assert.deepEqual(answer, { success: true, value: { applied: [], pushes: [], parted: [], entered: [], assumed: [], borne: [] } });
  });
});
