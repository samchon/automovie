import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedPieces,
  IAutoMovieStaging,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playInLegs } from "../test/playInLegs";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { cutPieces } from "./cutPieces";

type Played = ReturnType<typeof playInLegs>;

/** The cart has come as many metres along its way. It drives 4 m in 4 s, evenly to both sides of the middle. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within", within: { least: metres },
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
});
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id, location: TRIAL_LOCATION,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});
const goes = (id: string, body: string, at: IAutoMovieInstantReference, x: number): IAutoMovieStagingStatement =>
  goalOnPlace(id, at, onBody(body), { x, y: 0, z: 0 });

/** The drive without its crate, with a second box 1 m to the other side. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  const rig = createBlockRig({ id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  return {
    ...drive,
    bodies: [
      ...drive.bodies.filter(({ id }) => id !== "crate"),
      placeBody("other", rig, { place: { position: { x: -1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
  };
};

const numberOf = ({ timed }: Played, body: string): number => timed.staging.bodies.findIndex(({ id }) => id === body);
const entriesOf = (played: Played, body: string): readonly IAutoMovieResolvedPieces[] =>
  played.played.movement.pieces.filter((one) => one.body === numberOf(played, body));

/** The curves of a body up to a second. */
const upTo = (played: Played, body: string, second: number): readonly IAutoMovieResolvedPieces[] =>
  entriesOf(played, body)
    .filter(({ interval }) => interval.start < second)
    .map((one) => cutPieces(one, { start: one.interval.start, end: Math.min(one.interval.end, second) }));

/** Metres along X at which a body is. */
const readX = (played: Played, body: string, second: number): number => {
  const entry = entriesOf(played, body).find(({ interval }) => interval.start < second && second <= interval.end);
  assert.ok(entry !== undefined && entry.place !== null, `${body} has no place at ${second} s.`);
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(entry.place, second, "left", place);
  return place[0]!;
};

describe("A staging that is played from one decision to the next", (): void => {
  const plain: Played = playInLegs(stage([]));
  const half: readonly IAutoMovieStagingStatement[] = [comes("half way", 2)];
  const far: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 1), 3)]));
  const event: number = far.legs[1]!.second;

  test("one that decides nothing has one leg, in which every body begins", (): void => {
    assert.deepEqual(plain.legs, [{ second: -Infinity, bodies: ["cart", "box", "other"] }]);
  });

  test("an event ends the leg, and only the body that it concerns begins anew", (): void => {
    near(event, 2, 0.005, "the middle of the way");
    assert.deepEqual(far.legs.slice(1), [{ second: event, bodies: ["box"] }]);
  });

  test("what follows on the event is reached", (): void => {
    near(readX(far, "box", event + 1), 3, 1e-4, "the place of the box");
    assert.deepEqual(far.findings, []);
  });

  test("the movement before an event has the same bits whatever follows it", (): void => {
    const close: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 0.5), 1.5)]));
    assert.equal(close.legs[1]!.second, event);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(upTo(close, body, event), upTo(far, body, event));
  });

  test("a body that nothing concerns has the bits of the staging without the event", (): void => {
    for (const body of ["cart", "other"]) assert.deepEqual(entriesOf(far, body), entriesOf(plain, body));
  });

  test("events at one second end one leg, in whatever order they are written", (): void => {
    const [a, b] = [comes("a", 2), comes("b", 2)];
    const follow = [goes("one", "box", atMoment("a", 1), 2), goes("two", "other", atMoment("b", 1), -2)];
    const [first, second] = [playInLegs(stage([a, b, ...follow])), playInLegs(stage([b, a, ...follow]))];
    assert.deepEqual(first.legs, second.legs);
    assert.deepEqual(first.legs[1]!.bodies, ["box", "other"]);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(entriesOf(first, body), entriesOf(second, body));
  });

  test("ten events that each wait for the one before make eleven legs", (): void => {
    const names: readonly string[] = Array.from({ length: 10 }, (_, index) => `event ${index}`);
    const played: Played = playInLegs(stage(names.map((id, index) => comes(id, 0.35 * (index + 1), names[index - 1]))));
    assert.equal(played.legs.length, 11);
    assert.ok(played.legs.every(({ second }, index) => index === 0 || second > played.legs[index - 1]!.second));
    // Nothing follows on them, so nobody begins anew.
    assert.deepEqual(played.legs.slice(1).map(({ bodies }) => bodies), names.map(() => []));
    assert.deepEqual(played.played.movement.pieces, plain.played.movement.pieces);
  });

  test("a choice takes its group when its moment comes, and nothing of it happens before", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice", id: "chooses", location: TRIAL_LOCATION, at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const played: Played = playInLegs(stage([choice]));
    assert.deepEqual(played.legs.slice(1), [{ second: 2, bodies: ["box"] }]);
    assert.deepEqual(upTo(played, "box", 2), upTo(plain, "box", 2));
    near(readX(played, "box", 3), 2, 1e-4, "the place of the taken group");
    assert.deepEqual(entriesOf(played, "other"), entriesOf(plain, "other"));
  });

  test("what an event calls off is played up to it as if it were not called off", (): void => {
    const statements = (until: string | null): readonly IAutoMovieStagingStatement[] => [
      ...half,
      {
        type: "group", id: "called", location: TRIAL_LOCATION, statements: [goes("reaches", "box", atMoment("end"), 3)],
        ...(until === null ? {} : { until: atMoment(until) }),
      },
    ];
    const [whole, cut] = [playInLegs(stage(statements(null))), playInLegs(stage(statements("half way")))];
    assert.deepEqual(upTo(cut, "box", event), upTo(whole, "box", event));
    assert.deepEqual(cut.legs[1]!.bodies, ["box"]);
  });
});
