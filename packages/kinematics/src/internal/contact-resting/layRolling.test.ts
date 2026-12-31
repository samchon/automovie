import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { activeAt } from "../frame-moving/activeAt";
import type { ITimed } from "../leg-solving/ITimed";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { layRolling } from "./layRolling";
import { rolledAt } from "./rolledAt";

const LIFE = { start: 0, end: 4 };
const RADIUS: number = 0.25;
const OPEN = { type: "open" } as const;
const FREE: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };

/** A cart that goes 2 m in 4 seconds. Its wheel is on the ground until the half, or never. */
const cart = (rolls: boolean, extra: number, drift: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
  bodies: [placeGround(), placeBody("cart", createCartRig("cart", [{ id: "rear" }]), { place: { position: { x: 0, y: RADIUS, z: 0 }, rotation: TRIAL_ORIGIN.rotation } })],
  statements: [
    momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
    baseOf("travels", "cart", spanOf(atMoment("begin"), atMoment("end")), [], {
      root: { in: TRIAL_WORLD, keys: [0, 2].map((z, index) => ({ at: atMoment(index === 0 ? "begin" : "end"), place: { position: { x: index * drift, y: RADIUS, z }, rotation: TRIAL_ORIGIN.rotation } })) },
    }),
    ...Array.from({ length: extra }, (_, i) => momentAt(`unused${i}`, i / extra)),
    ...(rolls ? [{
      type: "relation" as const, id: "rolls", during: spanOf(atMoment("begin"), atMoment("half")),
      a: onBody("ground", "floor"), b: onBody("cart", "rearTread"), meet: "surfaces" as const, hold: FREE,
    }] : []),
  ],
});
const time = (rolls: boolean, extra: number = 0): ITimed => timeStaging(cart(rolls, extra, 0));
const UPRIGHT = standCurve("attitude", [0, 0, 0, 1], LIFE);
const PIECES: readonly IAutoMovieResolvedPieces[] = [
  { body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, -0.5, 0], LIFE), attitude: UPRIGHT, coordinates: [], still: new Float64Array(0) },
  { body: 1, interval: LIFE, holder: -1, place: lineCurve("place", 0, 4, [0, RADIUS, 0], [0, RADIUS, 2]), attitude: UPRIGHT, coordinates: [null], still: new Float64Array(1) },
];
const turnAt = (pieces: readonly IAutoMovieResolvedPieces[], second: number): number => {
  const curve: IAutoMovieStagedCurve | null | undefined = pieces.find(({ body, interval }) => body === 1 && interval.start < second && second <= interval.end)?.coordinates[0];
  assert.ok(curve, "a curve");
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", value);
  return value[0]!;
};

describe("Rolling that is laid over a movement", (): void => {
  /** Degrees of the wheel for a way in metres. It goes along its +Z, so the turn about +X is positive. */
  const turnOf = (way: number): number => ((way / RADIUS) * 180) / Math.PI;
  /** Degrees by which a way within the tolerance of the staging turns it. */
  const error: number = turnOf(TRIAL_SETTING.tolerance.distance);

  test("the wheel turns by the way, and runs on behind the touch", (): void => {
    const laid = layRolling(time(true), PIECES);
    assert.ok(laid.success);
    assert.deepEqual(laid.value.findings, []);
    for (const second of [0.5, 1, 2, 3, 4]) near(turnAt(laid.value.pieces, second), turnOf(second / 2), 2 * error, `at ${second} s`);
    // It is made anew from the same movement, so nothing is added up.
    const again = layRolling(time(true), PIECES);
    assert.ok(again.success);
    assert.deepEqual(again.value.pieces, laid.value.pieces);
    assert.equal(PIECES[1]!.coordinates[0], null);
  });

  test("lateral drift reaches the layer findings beside the retained turn", () => {
    const timed = time(true);
    const pieces = PIECES.map((one) => one.body === 0 ? one : {
      ...one, place: lineCurve("place", 0, 4, [0, RADIUS, 0], [0.2, RADIUS, 2]),
    });
    const laid = layRolling(timed, pieces);
    assert.ok(laid.success);
    near(turnAt(laid.value.pieces, 2), turnOf(1), 2 * error, "turn at release");
    const { findings } = laid.value;
    assert.equal(findings.length, 1);
    const warning = findings[0]!;
    assert.equal(warning.kind, "undecided");
    assert.equal(warning.severity, "warning");
    assert.ok(typeof warning.value === "number" && warning.value >= 0.1);
  });

  test("lateral drift survives compilation at its declared relation", () => {
    const result = AutoMovieKinematicsStagingPlaying.play({
      staging: cart(true, 0, 0.2), before: null, passes: bindPasses(),
      continues: null, rig: () => assert.fail("Inline rigs only"),
    });
    assert.ok(result.value);
    const warnings = result.value.findings.filter((one) => one.producer === "AutoMovieKinematicsSurfaceRolling.roll");
    assert.equal(warnings.length, 1, JSON.stringify(result.value.findings.map((one) => one.reason)));
    assert.equal(warnings[0]!.kind, "undecided");
    assert.equal(warnings[0]!.severity, "warning");
    assert.deepEqual(warnings[0]!.segments, ["statements", 4]);
  });

  test("where nothing rolls the movement stays the same", (): void => {
    const laid = layRolling(time(false), PIECES);
    assert.ok(laid.success);
    assert.equal(laid.value.pieces, PIECES);
  });

  test("a pose goes on from where the round side is, while it touches", (): void => {
    const timed: ITimed = time(true);
    const laid = layRolling(timed, PIECES);
    assert.ok(laid.success);
    const [place, ...rest] = rolledAt(timed, laid.value.pieces, 1, "left");
    assert.ok(place);
    assert.deepEqual([rest.length, place.statement, place.slip], [0, 4, [0, 0]]);
    for (const second of [0, 3]) assert.deepEqual(rolledAt(timed, laid.value.pieces, second, "left"), []);
  });

  test("surfaces are asked for only while something rolls on them", (): void => {
    const timed: ITimed = time(true);
    let asked: number = 0;
    const passes: ITimed["passes"] = { ...timed.passes, prepareSurfaces: (stage) => { ++asked; return timed.passes.prepareSurfaces(stage); } };
    for (const second of [0, 3]) rolledAt({ ...timed, passes }, PIECES, second, "left");
    assert.equal(asked, 0);
    assert.equal(rolledAt({ ...timed, passes }, PIECES, 1, "left").length, 1);
    assert.equal(asked, 1);
  });

  test("a rolling read uses the active numbers once on either side of the contact", () => {
    const timed = time(true);
    for (const side of ["left", "right"] as const)
      for (const second of [0, 1, 2, 3]) {
        const present = activeAt(timed.staging, timed.schedule.seconds, second);
        const limited = { ...timed, present };
        assert.deepEqual(rolledAt(limited, PIECES, second, side), rolledAt(timed, PIECES, second, side));
      }

    // Unrelated moments must not be read a second time after activeAt.
    for (const size of [32, 64]) {
      let read = 0;
      const idle = time(false, size);
      const statements = idle.staging.statements.map((original) => ({
        ...original,
        get statement() { ++read; return original.statement; },
      }));
      const none = { ...idle, staging: { ...idle.staging, statements }, present: new Int32Array() };
      for (const second of [0, 1, 2, 3]) assert.deepEqual(rolledAt(none, PIECES, second, "left"), []);
      assert.equal(read, 0);
    }
  });

  test("a round side slides over a plane that is open both ways", (): void => {
    const timed: ITimed = time(true);
    const staging: ITimed["staging"] = {
      ...timed.staging,
      statements: timed.staging.statements.map((one) => {
        const { statement } = one;
        return statement.type === "relation" ? { ...one, statement: { ...statement, hold: { ...statement.hold, x: OPEN, z: OPEN } } } : one;
      }),
    };
    assert.deepEqual(rolledAt({ ...timed, staging }, PIECES, 1, "left"), []);
  });
});
