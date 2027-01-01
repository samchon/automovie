import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playInLegs } from "../test/playInLegs";
import { assertHasKnots, assertKnotSides, assertSameBits, readBodySide } from "../test/trial/curveSides";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";

type Played = ReturnType<typeof playInLegs>;

/** The cart comes to the middle of its way after 2 s. */
const half: IAutoMovieStagingStatement = {
  type: "instant", id: "half way",
  at: {
    type: "event",
    that: { type: "within", within: { least: 2 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } } },
  },
};
const turns = (id: string, at: string, value: number, after: number = 0): IAutoMovieStagingStatement =>
  goalOnValue({ id, at: atMoment(at, after), body: "arm", of: "h0", axis: "turn", value, spread: 0 });
/** What is said of the arm until the cart is half way. */
const until = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingStatement => ({
  type: "group", id: "first", until: atMoment("half way"), statements,
});

/** The drive with an arm of one hinge beside it. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  return {
    ...drive,
    bodies: [...drive.bodies.filter(({ id }) => id !== "crate"), placeBody("arm", createReachRig("arm", ["y"], 0.5, 0), {}, true)],
  };
};

const pieceAt = ({ timed, played }: Played, body: string, second: number, side: AutoMovieCompilerSide): IAutoMovieResolvedPieces => {
  const number: number = timed.staging.bodies.findIndex(({ id }) => id === body);
  const found = played.movement.pieces.find(
    ({ body: own, interval: { start, end } }) => own === number && (side === "left" ? start < second && second <= end : start <= second && second < end),
  );
  assert.ok(found !== undefined, `${body} has no movement at ${second} s.`);
  return found;
};
const read = (curve: IAutoMovieStagedCurve | null, second: number, side: AutoMovieCompilerSide, component: number): { readonly value: number; readonly rate: number } => {
  assert.ok(curve !== null, "It moves.");
  const [values, rates]: readonly [Float64Array, Float64Array] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, 0);
  return { value: values[component]!, rate: rates[component]! };
};
const turnAt = (played: Played, second: number, side: AutoMovieCompilerSide) => read(pieceAt(played, "arm", second, side).coordinates[0]!, second, side, 0);
const wayAt = (played: Played, second: number, side: AutoMovieCompilerSide) => read(pieceAt(played, "cart", second, side).place, second, side, 2);

/** Both sides of the begin of the second leg, where something moves. */
const sidesOf = (played: Played, readAt: typeof turnAt): ReturnType<typeof turnAt> => {
  const { second } = played.legs[1]!;
  const [left, right] = [readAt(played, second, "left"), readAt(played, second, "right")];
  near(right.value, left.value, 1e-9, "the value goes over the second");
  near(right.rate, left.rate, 1e-9, "the rate goes over the second");
  return left;
};

describe("A body that goes on when something is decided", (): void => {
  test("a joint that gets another target turns from the value and the rate that it has", (): void => {
    const played: Played = playInLegs(stage([half, until([turns("there", "end", 40)]), turns("back", "half way", 10, 1)]));
    assert.deepEqual(played.legs[1]!.bodies, ["arm"]);
    assert.ok(sidesOf(played, turnAt).rate > 1, "It was on its way.");
    near(turnAt(played, played.legs[1]!.second + 1, "left").value, 10, 0.06, "the new target");
  });

  test("a joint that nothing leads any more runs out and stays, and never beyond where it was going", (): void => {
    const played: Played = playInLegs(stage([half, until([turns("there", "end", 40)])]));
    const { value } = sidesOf(played, turnAt);
    const end = turnAt(played, 4, "left");
    near(end.rate, 0, 1e-9, "the rate at the end");
    assert.ok(value < end.value && end.value < 40, `${end.value} degrees at the end`);
  });

  test("a root whose way is broken off brakes in its direction and stays", (): void => {
    const drive: IAutoMovieStaging = stage([half]);
    const played: Played = playInLegs({
      ...drive, statements: drive.statements.map((one) => (one.type === "path" ? until([one]) : one)),
    });
    assert.deepEqual(played.legs[1]!.bodies, ["cart"]);
    const { value, rate } = sidesOf(played, wayAt);
    const end = wayAt(played, 4, "left");
    near(end.rate, 0, 1e-9, "the speed at the end");
    assert.ok(rate > 0 && value < end.value && end.value < 4, `${end.value} m at the end`);
  });

  test("a joint called off at an earlier cut resumes from the finished curve at the later decision", (): void => {
    const base = (later: boolean): IAutoMovieStaging => stage([
      momentAt("early", 1), half,
      { type: "group", id: "short", until: atMoment("early"), statements: [turns("there", "end", 40)] },
      ...(later ? [turns("back", "half way", 10, 1)] : []),
    ]);
    const played: Played = playInLegs(base(true));
    const control: Played = playInLegs(base(false));
    assert.equal(played.legs.length, 3);
    near(played.legs[1]!.second, 1, 1e-3, "the earlier cut");
    near(played.legs[2]!.second, 2, 1e-3, "the later decision");
    assert.deepEqual(played.legs[1]!.bodies, ["arm"]);
    const pieces = played.played.movement.pieces;
    const arm = played.timed.staging.bodies.findIndex(({ id }) => id === "arm");
    const event = played.legs[2]!.second;
    // Before the later decision the bits are those of the leg played without it.
    assertSameBits(pieces, control.played.movement.pieces, arm, [0.5, 1, 1.5]);
    assertSameBits(pieces, control.played.movement.pieces, arm, [1], ["left", "right"]);
    assertHasKnots(pieces, arm, [1, event]);
    assertKnotSides({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: arm,
      seconds: [0.5, 1, 1.5, event, event + 1],
    });
    // The resumed leg continues from the finished value and rate at the later decision.
    const left = readBodySide({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: arm, second: event, side: "left",
    });
    const right = readBodySide({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: arm, second: event, side: "right",
    });
    const one = left.coordinates[0];
    const other = right.coordinates[0];
    assert.ok(one !== null && other !== null);
    near(other.values[0]!, one.values[0]!, 1e-9, "the value at the resume");
    near(other.rates[0]!, one.rates[0]!, 1e-9, "the rate at the resume");
    near(turnAt(played, event + 1, "left").value, 10, 0.06, "the new target");
    assert.deepEqual(played.findings, []);
  });

  test("a released body resumes its statements from the finished state after the release", (): void => {
    const drive = createDrive([]);
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const placeAt = (x: number) => ({ position: { x, y: 2, z: 0 }, rotation: TRIAL_ORIGIN.rotation });
    const stageOf = (later: boolean): IAutoMovieStaging => ({
      ...drive, id: "released",
      bodies: [
        drive.bodies[0]!,
        placeBody("block", rig, { place: placeAt(3) }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("free", 0.5), momentAt("back", 1.5), momentAt("half", 2), momentAt("end", 4),
        baseOf("goes", "block", spanOf(atMoment("begin"), atMoment("end")), [], {
          root: {
            in: TRIAL_WORLD,
            keys: [
              { at: atMoment("begin"), place: placeAt(3) },
              { at: atMoment("end"), place: placeAt(5) },
            ],
          },
        }),
        { type: "release", id: "falls", during: spanOf(atMoment("free"), atMoment("back")), body: "block" },
        ...(later ? [{
          type: "choice", id: "decides", at: atMoment("half"),
          groups: [{
            id: "go",
            when: {
              type: "within", within: { least: -1 },
              measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
            },
            statements: [goalOnPlace("stops", atMoment("half", 1), onBody("block"), { x: 4, y: 2, z: 0 })],
          }],
        } satisfies IAutoMovieStagingStatement] : []),
      ],
    });
    const played = playInLegs(stageOf(true));
    const control = playInLegs(stageOf(false));
    assert.equal(played.legs.length, 2);
    near(played.legs[1]!.second, 2, 1e-3, "the decision after the release");
    assert.ok(played.legs[1]!.bodies.includes("block"));
    const pieces = played.played.movement.pieces;
    const block = played.timed.staging.bodies.findIndex(({ id }) => id === "block");
    assertSameBits(pieces, control.played.movement.pieces, block, [0.5, 1, 1.5], ["left", "right"]);
      assertSameBits(pieces, control.played.movement.pieces, block, [1.75, 2], ["left"]);
    assertKnotSides({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: block,
      seconds: [0.5, 1, 1.5, 2, 3],
    });
    assert.deepEqual(played.findings, []);
  });

  test("a supported body resumes on both sides of a decision and stays on its support", (): void => {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const placeAt = (x: number) => ({ position: { x, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation });
    const stageOf = (later: boolean): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "supported", end: atMoment("end"),
      bodies: [placeGround(), placeBody("block", rig, { place: placeAt(0) })],
      statements: [
        momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
        baseOf("slides", "block", spanOf(atMoment("begin"), atMoment("end")), [], {
          root: {
            in: TRIAL_WORLD,
            keys: [{ at: atMoment("begin"), place: placeAt(0) }, { at: atMoment("end"), place: placeAt(2) }],
          },
        }),
        meetAt("stands", spanOf(atMoment("begin"), atMoment("end")), offsetFrom(onBody("ground", "floor"), { x: 0, y: 0.1, z: 0 }), onBody("block"), {
          hold: { x: { type: "open" }, z: { type: "open" } },
        }),
        ...(later ? [{
          type: "choice", id: "decides", at: atMoment("half"),
          groups: [{
            id: "go",
            when: {
              type: "within", within: { least: -1 },
              measure: { type: "distance", from: TRIAL_WORLD, to: onBody("block"), along: { x: 1, y: 0, z: 0 } },
            },
            statements: [goalOnPlace("stops", atMoment("half", 1), onBody("block"), { x: 1, y: 0.1, z: 0 })],
          }],
        } satisfies IAutoMovieStagingStatement] : []),
      ],
    });
    const played = playInLegs(stageOf(true));
    const control = playInLegs(stageOf(false));
    assert.equal(played.legs.length, 2);
    near(played.legs[1]!.second, 2, 1e-3, "the decision during support");
    assert.ok(played.legs[1]!.bodies.includes("block"));
    const pieces = played.played.movement.pieces;
    const block = played.timed.staging.bodies.findIndex(({ id }) => id === "block");
    assertSameBits(pieces, control.played.movement.pieces, block, [0.5, 1, 1.5], ["left", "right"]);
    assertKnotSides({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: block,
      seconds: [0.5, 1, 1.5, 2, 3],
    });
    const support = played.timed.staging.statements.find((one) => one.statement.type === "relation" && one.statement.id === "stands");
    assert.ok(support !== undefined);
    assert.ok(played.timed.schedule.seconds[support.from]! <= 2 && 2 <= played.timed.schedule.seconds[support.to]!);
    for (const second of [1, 2, 3]) {
      const at = readBodySide({
        pieces, staging: played.timed.staging, passes: played.timed.passes, body: block, second, side: "left",
      });
      near(at.position[1]!, 0.1, TRIAL_SETTING.tolerance.distance, `the supported height at ${second} s`);
    }
    assert.deepEqual(played.findings, []);
  });
});
