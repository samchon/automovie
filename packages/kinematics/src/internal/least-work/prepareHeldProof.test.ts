import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { cutStaged } from "../test/cutStaged";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IFaults } from "./IFaults";
import { prepareHeldProof } from "./prepareHeldProof";
import { prepareStatementPose } from "./prepareStatementPose";
import { sizeRow } from "./sizeRow";
import { statementFaults } from "./statementFaults";
import { weighRows } from "./weighRows";

const END: number = 1 / 30;
const SPAN = { start: 0, end: END };
const LINK: number = 0.3;
/** The greatest of u (u - 1/2) (u - 1), at half of 1 - 1 / sqrt 3. */
const PEAK: number = 1 / (12 * Math.sqrt(3));
const OPEN = { type: "open" } as const;

/** A turn in degrees that is 0 at the begin, halfway and at the end, and `peak` between them. */
const wave = (peak: number): IAutoMovieStagedCurve => {
  const size: number = peak / PEAK;
  return {
    kind: "scalar", width: 1, times: Float64Array.of(0, END),
    coefficients: Float64Array.of(0, size / (2 * END), (-1.5 * size) / (END * END), size / (END * END * END)),
  };
};

describe("What two held frames do between two readings", (): void => {
  /**
   * Hold the tip of an arm of two hinges, and count the poses that are read.
   *
   * @param joints Turns of both hinges, degrees.
   * @param speed Metres per second along `+X` of the arm and of the block that has the pin. Absent, the world has it.
   */
  const look = (
    joints: readonly (IAutoMovieStagedCurve | null)[],
    hold: IAutoMovieDirections,
    speed?: number,
  ): { readonly found: IFaults; readonly poses: number } => {
    const { staging, numbers } = stateBodies({
      bodies: [
        { rig: drawChain("arm", [{ length: LINK }, { length: LINK }]) },
        { rig: createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) },
      ],
      instants: { start: 0, last: END },
      statements: [{
        type: "relation", id: "pin", meet: "frames",
        a: speed === undefined ? TRIAL_WORLD : onBody("block"), b: onBody("arm", "tip"),
        during: spanOf(atMoment("start"), atMoment("last")), hold,
      }],
    });
    const pieces = [joints, []].map((coordinates, body): IAutoMovieResolvedPieces => ({
      body, holder: -1, interval: SPAN, coordinates, still: new Float64Array(coordinates.length),
      place: lineCurve("place", 0, END, [0, 0, 0], [(speed ?? 0) * END, 0, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], SPAN),
    }));
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule: cutStaged(staging, END), interval: SPAN, last: null, masses: [], clearances: [], wanted: [],
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), pieces,
    };
    const number: number = numbers.get("pin")!;
    const readPose = prepareStatementPose(props, number);
    let poses: number = 0;
    const found: IFaults = statementFaults(props, number, null, SPAN, undefined, undefined, (second, side) => {
      ++poses;
      return readPose(second, side);
    });
    assert.equal(found.missing, null);
    return { found, poses };
  };
  /** Fold the arm out of its straight line by an angle, degrees. Its tip then stays on the line and comes nearer. */
  const fold = (peak: number): readonly IAutoMovieStagedCurve[] => [wave(peak), wave(-2 * peak)];
  const pinned: IAutoMovieDirections = { y: { type: "held", value: 2 * LINK }, turnX: OPEN };

  test("a point that dips twice under the support plane between level readings is found", () => {
    const { staging, numbers } = stateBodies({
      bodies: [
        { rig: drawChain("arm", [{ length: LINK }, { length: LINK }]) },
        { fixed: true, rig: createBlockRig({
          id: "floor", mass: null, half: { x: 1, y: 0.1, z: 1 },
          sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2 * LINK, z: 0 } }, patch: { x: 1, z: 1 } }],
        }) },
      ],
      instants: { start: 0, last: END },
      statements: [{
        type: "relation", id: "on", meet: "surfaces", a: onBody("floor", "top"), b: onBody("arm", "tip"),
        during: spanOf(atMoment("start"), atMoment("last")), hold: { x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      }],
    });
    const read = (angle: number): IFaults => statementFaults({
      staging, schedule: cutStaged(staging, END), interval: SPAN, last: null, masses: [], clearances: [], wanted: [],
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces: [{ body: 0, holder: -1, interval: SPAN, coordinates: fold(angle), still: new Float64Array(2),
        place: standCurve("place", [0, 0, 0], SPAN), attitude: standCurve("attitude", [0, 0, 0, 1], SPAN) }],
    }, numbers.get("on")!, null, SPAN);
    const found = read(7.5);
    assert.equal(found.missing, null);
    assert.equal(found.faults.length, 2);
    for (const miss of found.faults) assert.ok(miss.remains.value < -0.0045);
    assert.deepEqual(read(1).faults, []);
  });

  for (const plane of [true, false])
    test(`a point leaves ${plane ? "a plane named second" : "a second point"} between passing readings`, () => {
      const { staging, numbers } = stateBodies({
        bodies: [
          { rig: drawChain("arm", [{ length: LINK }, { length: LINK }]) },
          { fixed: true, rig: createBlockRig({
            id: "floor", mass: null, half: { x: 1, y: 0.1, z: 1 },
            sites: [{
              id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2 * LINK, z: 0 } },
              ...(plane && { patch: { x: 1, z: 1 } }),
            }],
          }) },
        ],
        instants: { start: 0, last: END },
        statements: [{
          type: "relation", id: "on", meet: "surfaces", a: onBody("arm", "tip"), b: onBody("floor", "top"),
          during: spanOf(atMoment("start"), atMoment("last")), hold: { x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        }],
      });
      const read = (angle: number) => statementFaults({
        staging, schedule: cutStaged(staging, END), interval: SPAN, last: null, masses: [], clearances: [], wanted: [],
        reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
        pieces: [{ body: 0, holder: -1, interval: SPAN, coordinates: fold(angle), still: new Float64Array(2),
          place: standCurve("place", [0, 0, 0], SPAN), attitude: standCurve("attitude", [0, 0, 0, 1], SPAN) }],
      }, numbers.get("on")!, null, SPAN);
      const found = read(7.5);
      assert.equal(found.missing, null);
      assert.equal(found.faults.length, 2);
      for (const miss of found.faults)
        assert.ok((plane ? -1 : 1) * miss.remains.value > 0.0045);
      assert.deepEqual(read(1).faults, []);
    });

  test("a folding tip leaves a moving interval even where all three endpoint rates vanish", () => {
    const bound = (from: number, to: number) => ({ keys: [
      { at: atMoment("start"), value: from, rate: 0 },
      { at: atMoment("last"), value: to, rate: 0 },
    ] });
    const hold: IAutoMovieDirections = {
      y: { type: "bounded", least: bound(0.6, 0.5999), most: bound(0.601, 0.602) },
      x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN,
    };
    const { found } = look(fold(7.5), hold);
    assert.equal(found.faults.length, 2);
    for (const miss of found.faults) assert.ok(miss.remains.value < -0.0044);
    assert.deepEqual(look(fold(1), hold).found.faults, []);
  });

  test("a tip that leaves its pin between readings on it is found", (): void => {
    // Straight, the arm gives its tip no speed however fast its hinges turn, so all three readings are at rest on the pin.
    for (const speed of [undefined, 3]) {
      const angle: number = 7.5;
      const { found, poses } = look(fold(angle), pinned, speed);
      // The two lobes are separated by the straight pose halfway through the wave.
      assert.equal(found.faults.length, 2);
      const drop: number = 2 * LINK * (1 - Math.cos((angle * Math.PI) / 180));
      assert.ok(drop > 0.005);
      for (const [index, miss] of found.faults.entries()) {
        assert.ok(miss.remains.value < -0.9 * drop && miss.remains.value >= -drop - 1e-12, `${miss.remains.value} m`);
        assert.ok(miss.interval.start > index * END / 2 && miss.interval.end < (index + 1) * END / 2);
      }
      assert.ok(poses > 3);
    }
  });

  test("a tip that stays within the tolerance is proved with few more readings", (): void => {
    // It comes nearer by 0.2 mm of the 1 mm that is allowed.
    const angle: number = (Math.acos(1 - 0.0002 / (2 * LINK)) * 180) / Math.PI;
    for (const speed of [undefined, 3]) {
      const { found, poses } = look(fold(angle), pinned, speed);
      assert.deepEqual(found.faults, []);
      assert.ok(poses <= 6, `${poses} poses`);
    }
  });

  test("a passing contact with coincident moving limits keeps its open time across reuse and clipping", () => {
    const line = { keys: [
      { at: atMoment("start"), value: 0, rate: 0.01 },
      { at: atMoment("last"), value: 0.01 * END, rate: 0.01 },
    ] };
    const rig = createBlockRig({ id: "slider", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
    const stage = (insert: boolean) => stateBodies({
      bodies: [{ rig }],
      instants: { start: 0, last: END, ...(insert && { extra: END / 3 }) },
      statements: [{
        type: "relation", id: "guide", meet: "frames", a: TRIAL_WORLD, b: onBody("slider"),
        during: spanOf(atMoment("start"), atMoment("last")),
        hold: { x: { type: "bounded", least: line, most: line } },
      }],
    });
    const { staging, numbers } = stage(false);
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule: cutStaged(staging, END), interval: SPAN, last: null, masses: [], clearances: [], wanted: [],
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces: [{
        body: 0, holder: -1, interval: SPAN, coordinates: [], still: new Float64Array(),
        place: lineCurve("place", 0, END, [0, 0, 0], [0.01 * END, 0, 0]),
        attitude: standCurve("attitude", [0, 0, 0, 1], SPAN),
      }],
    };
    const check = (input: AutoMovieKinematicsBaseChecking.IProps) =>
      acceptStaged(AutoMovieKinematicsBaseChecking.check(input));
    const answer = (checked: AutoMovieKinematicsBaseChecking.IChecked, statement = numbers.get("guide")!) => {
      const guide = checked.answers.requirements.find((one) => one.asked?.statement === statement);
      assert.ok(guide?.parts);
      assert.deepEqual([guide.violations, guide.untested], [[], []]);
      return guide.parts;
    };
    const checked = check(props);
    const parts = answer(checked);
    assert.deepEqual(parts.flatMap((one) => one.unproved ?? []), [SPAN]);
    const last = { ...props, checked };
    assert.equal(answer(check({ ...props, last })), parts);
    const inserted = stage(true);
    const shifted = {
      ...props, staging: inserted.staging, schedule: cutStaged(inserted.staging, END),
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: inserted.staging })),
    };
    const moved = check({ ...shifted, last });
    assert.notEqual(numbers.get("guide"), inserted.numbers.get("guide"));
    assert.deepEqual(moved, check(shifted));
    assert.equal(answer(moved, inserted.numbers.get("guide")!), parts);
    assert.deepEqual(check({ ...props, last: { ...shifted, checked: moved } }), checked);
    const prefix = { ...props, interval: { start: 0, end: END / 2 } };
    const shorter = check({ ...prefix, last });
    assert.deepEqual(shorter, check(prefix));
    assert.deepEqual(answer(shorter).flatMap((one) => one.unproved ?? []), [prefix.interval]);
    assert.deepEqual(parts.flatMap((one) => one.unproved ?? []), [SPAN]);
    const restored = check({ ...props, last: { ...prefix, checked: shorter } });
    assert.deepEqual(restored, checked);

    // A jump at the cut affects only its right side. The left part
    // keeps its sampled gap even while the right part has a measured miss.
    const half = END / 2;
    const piece = (start: number, end: number, offset: number): IAutoMovieResolvedPieces => ({
      ...props.pieces[0]!, interval: { start, end },
      place: lineCurve("place", start, end, [0.01 * start + offset, 0, 0], [0.01 * end + offset, 0, 0]),
      attitude: standCurve("attitude", [0, 0, 0, 1], { start, end }),
    });
    const left = piece(0, half, 0);
    const split = { ...props, pieces: [left, piece(half, END, 0)] };
    const both = check(split);
    const open = answer(both);
    assert.deepEqual(open.flatMap((part) => part.unproved ?? []), [left.interval, split.pieces[1]!.interval]);
    const changed = { ...props, pieces: [left, piece(half, END, 0.002)] };
    const missed = check({ ...changed, last: { ...split, checked: both } });
    assert.deepEqual(missed, check(changed));
    const guide = missed.answers.requirements.find((one) => one.asked?.statement === numbers.get("guide"));
    assert.ok(guide?.parts);
    assert.equal(guide.parts[0], open[0]);
    assert.deepEqual(guide.parts.flatMap((part) => part.unproved ?? []), [left.interval]);
    assert.deepEqual(guide.violations.map((one) => one.interval), [changed.pieces[1]!.interval]);
    const undone = check({ ...split, last: { ...changed, checked: missed } });
    assert.deepEqual(undone, both);
    assert.equal(answer(undone)[0], open[0]);
  });

  for (const anchor of ["start", "last"])
    test(`a turn kept from the ${anchor} instant is checked on both sides of the midpoint`, () => {
      const { found } = look([wave(0.3), null], {
        x: OPEN, y: OPEN, z: OPEN, turnX: { type: "kept", at: atMoment(anchor) }, turnY: OPEN, turnZ: OPEN,
      });
      assert.equal(found.faults.length, 2);
      assert.ok(found.faults[0]!.remains.value > 0.27);
      assert.ok(found.faults[1]!.remains.value < -0.27);
    });

  test("a chain that stands needs both ends alone", (): void => {
    const { found, poses } = look([null, null], pinned);
    assert.deepEqual([found.faults, poses], [[], 2]);
    assert.equal(found.parts![0]!.unproved, undefined);
  });

  test("a turn between readings without one is found, and one inside the tolerance is proved", (): void => {
    const free: IAutoMovieDirections = { x: OPEN, y: OPEN, z: OPEN };
    const { found } = look([wave(0.3), null], free);
    assert.equal(found.faults.length, 2);
    for (const { remains: { value, unit } } of found.faults) {
      assert.equal(unit, "deg");
      assert.ok(Math.abs(value) > 0.27 && Math.abs(value) <= 0.3 + 1e-9, `${value} degrees`);
    }
    assert.ok(found.faults[0]!.remains.value * found.faults[1]!.remains.value < 0);
    const quiet = look([wave(0.03), null], free);
    assert.deepEqual([quiet.found.faults, quiet.poses], [[], 3]);
  });

  test("a held turn can leave its tolerance while the other turns are free", () => {
    const free: IAutoMovieDirections = { x: OPEN, y: OPEN, z: OPEN, turnY: OPEN, turnZ: OPEN };
    for (const sign of [-1, 1]) {
      const { found } = look([wave(sign * 0.3), null], free);
      assert.equal(found.faults.length, 2);
      assert.ok(found.faults[0]!.remains.value * sign > 0.27);
      assert.ok(found.faults[1]!.remains.value * sign < -0.27);
    }
    const quiet = look([wave(0.001), null], free);
    assert.deepEqual([quiet.found.faults, quiet.poses], [[], 3]);
  });

  for (const kind of ["place", "turn"] as const)
    test(`a keyed ${kind} leaves a still arm twice between readings`, () => {
      const check = (peak: number) => {
        const rate = peak / (2 * END * PEAK);
        const keyed = { type: "held", value: { keys: [
          { at: atMoment("start"), value: 0, rate },
          { at: atMoment("last"), value: 0, rate },
        ] } } as const;
        return look([null, null], {
          x: kind === "place" ? keyed : OPEN, y: OPEN, z: OPEN,
          turnX: kind === "turn" ? keyed : OPEN, turnY: OPEN, turnZ: OPEN,
        });
      };
      const peak = kind === "place" ? 0.003 : 0.3;
      const { found } = check(peak);
      assert.equal(found.faults.length, 2);
      assert.ok(found.faults[0]!.remains.value < -0.9 * peak);
      assert.ok(found.faults[1]!.remains.value > 0.9 * peak);
      assert.deepEqual(check(peak / 30).found.faults, []);
    });

  test("a nonzero held turn can leave its tolerance while the other turns are free", () => {
    const free: IAutoMovieDirections = {
      x: OPEN, y: OPEN, z: OPEN, turnX: { type: "held", value: 10 }, turnY: OPEN, turnZ: OPEN,
    };
    const moved = (peak: number) => {
      const curve = wave(peak);
      curve.coefficients[0] = 10;
      return look([curve, null], free);
    };
    const { found } = moved(0.3);
    assert.equal(found.faults.length, 2);
    assert.ok(found.faults[0]!.remains.value > 0.27);
    assert.ok(found.faults[1]!.remains.value < -0.27);
    const quiet = moved(0.001);
    assert.deepEqual([quiet.found.faults, quiet.poses], [[], 3]);
  });

  test("partial turn within sixty degrees on two axes needs no subdivision and a crossing is detected", () => {
    const range = { type: "bounded", least: -60, most: 60 } as const;
    const hold = { x: OPEN, y: OPEN, z: OPEN, turnX: range, turnY: OPEN, turnZ: range };
    for (const sign of [-1, 1]) {
      const still = wave(0);
      still.coefficients[0] = sign * 45;
      const quiet = look([still, null], hold);
      assert.deepEqual(quiet.found.faults, []);
      assert.equal(quiet.found.parts![0]!.unproved, undefined);
      assert.ok(quiet.poses <= 3);
      const crossing = wave(sign * 0.3);
      crossing.coefficients[0] = sign * 60;
      const { found } = look([crossing, null], hold);
      assert.equal(found.faults.length, 1);
      assert.ok(sign * found.faults[0]!.remains.value > 0.27);
    }
  });

  test.each([-1, 1])("a partial turn approaches the tilt limit from inside, direction %i", (sign) => {
    const range = { type: "bounded", least: -60, most: 60 } as const;
    // The incoming linear tilt stays below 60 degrees. At the end only the
    // outgoing piece jumps to 65. The incoming proof cannot read that side.
    const tilt: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, END, 2 * END),
      coefficients: Float64Array.of(59.75 * sign, 0.24 * sign / END, 0, 0, 65 * sign, 0, 0, 0),
    };
    const { found, poses } = look([tilt, null], {
      x: OPEN, y: OPEN, z: OPEN, turnX: range, turnY: OPEN, turnZ: range,
    });
    assert.deepEqual(found.faults, []);
    assert.equal(found.parts![0]!.unproved, undefined);
    assert.ok(poses <= 3);
  });

  test("a partial turn close to half a turn needs a check on the far side", () => {
    const curve = wave(0.3);
    curve.coefficients[0] = 179.95;
    const { found } = look([curve, null], {
      x: OPEN, y: OPEN, z: OPEN, turnX: { type: "held", value: 179.95 }, turnY: OPEN, turnZ: OPEN,
    });
    assert.equal(found.faults.length, 2);
    assert.ok(found.faults[0]!.remains.value > 0.27);
    assert.ok(found.faults[1]!.remains.value < -0.27);
  });

  test("a patch that switches its lowest edge cannot use its centre alone as the height", () => {
    const { staging, numbers } = stateBodies({
      bodies: ["block", "floor"].map((id) => ({
        fixed: id === "floor",
        rig: createBlockRig({ id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 },
          sites: [{ id: "face", frame: TRIAL_ORIGIN, patch: { x: 0.1, z: 0.1 } }] }),
      })),
      statements: [{
        type: "relation", id: "on", meet: "surfaces", a: onBody("floor", "face"), b: onBody("block", "face"),
        during: spanOf(atMoment("start"), atMoment("last")),
        hold: { x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      }],
    });
    const one = staging.statements[numbers.get("on")!]!;
    const whole = { start: 0, end: 1 };
    const prove = (angle: number, height: number) => {
      assert.ok(one.statement.type === "relation");
      const x = Math.sin(angle / 2);
      const w = Math.cos(angle / 2);
      const pieces: IAutoMovieResolvedPieces[] = [{
        body: 0, holder: -1, interval: whole, coordinates: [], still: new Float64Array(),
        place: standCurve("place", [0, height + 0.1 * Math.sin(angle), 0], whole),
        attitude: lineCurve("attitude", 0, 1, [-x, 0, 0, w], [x, 0, 0, w]),
      }];
      const between = prepareHeldProof({ staging, schedule: cutStaged(staging, 1), pieces }, one, one.statement);
      const at = (second: number) => weighRows(second, [{ ...sizeRow("y", "m", height, [0, 0], 0.001), change: null }]);
      if (angle === 0 && height === 0.0009) {
        // The turn is constant. Its proof cannot cover an absent height at the first reading.
        const combined = prepareHeldProof({ staging, schedule: cutStaged(staging, 1), pieces }, one, {
          meet: "surfaces", hold: { ...one.statement.hold, turnY: { type: "held", value: 0 } },
        });
        const turn = { ...sizeRow("turnY", "deg", 0, [0, 0], 0.1), change: 0 };
        const last = weighRows(1, [...at(1).rows, turn]);
        assert.equal(combined(weighRows(0, [turn]), last, whole), false);
        assert.equal(combined(weighRows(0, [...at(0).rows, turn]), last, whole), true);
      }
      return between(at(0), at(1), whole);
    };
    assert.equal(prove(0.04, 0), false);
    assert.equal(prove(0, 0.0009), true);
    assert.equal(prove(0, 0.0011), false);
  });

  test("a slip that counts from the first reading is proved without a rate there", (): void => {
    const { staging, numbers } = stateBodies({
      bodies: ["block", "floor"].map((id) => ({
        fixed: id === "floor",
        rig: createBlockRig({
          id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 },
          sites: [{ id: "face", frame: TRIAL_ORIGIN, patch: { x: 0.1, z: 0.1 } }],
        }),
      })),
      instants: { start: 0, last: 1 },
      statements: [{
        type: "relation", id: "rest", meet: "surfaces", a: onBody("floor", "face"), b: onBody("block", "face"),
        during: spanOf(atMoment("start"), atMoment("last")), hold: {},
      }],
    });
    const one = staging.statements[numbers.get("rest")!]!;
    assert.ok(one.statement.type === "relation");
    /** Slide by `way` metres in one second at an even gain of speed. */
    const prove = (way: number): boolean | null => {
      const whole = { start: 0, end: 1 };
      const pieces: IAutoMovieResolvedPieces[] = [{
        body: 0, holder: -1, interval: whole, coordinates: [], still: new Float64Array(),
        place: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, way, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        attitude: standCurve("attitude", [0, 0, 0, 1], whole),
      }];
      assert.ok(one.statement.type === "relation");
      const between = prepareHeldProof({ staging, schedule: cutStaged(staging, 1), pieces }, one, one.statement);
      return between(
        weighRows(0, []),
        weighRows(1, [{ ...sizeRow("x", "m", way, [0, 0], 0.001), change: 2 * way }]),
        whole,
      );
    };
    assert.equal(prove(0.0009), true);
    assert.equal(prove(0.0011), false);
  });

  test("a surface held only against slip has no row at first contact but can slide later", () => {
    const { staging, numbers } = stateBodies({
      bodies: ["block", "floor"].map((id) => ({
        fixed: id === "floor",
        rig: createBlockRig({
          id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 },
          sites: [{ id: "face", frame: TRIAL_ORIGIN, patch: { x: 0.1, z: 0.1 } }],
        }),
      })),
      instants: { start: 0, last: END },
      statements: [{
        type: "relation", id: "slide", meet: "surfaces", a: onBody("floor", "face"), b: onBody("block", "face"),
        during: spanOf(atMoment("start"), atMoment("last")),
        hold: { y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      }],
    });
    const read = (distance: number): IFaults => statementFaults({
      staging, schedule: cutStaged(staging, END), interval: SPAN, last: null, masses: [], clearances: [], wanted: [],
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces: [{
        body: 0, holder: -1, interval: SPAN, coordinates: [], still: new Float64Array(),
        place: lineCurve("place", 0, END, [0, 0, 0], [distance, 0, 0]),
        attitude: standCurve("attitude", [1, 0, 0, 0], SPAN),
      }],
    }, numbers.get("slide")!, null, SPAN);
    const missed = read(0.002);
    assert.equal(missed.missing, null);
    assert.deepEqual(missed.faults.map((fault) => fault.worst), [END]);
    const inside = read(0.0009);
    assert.deepEqual([inside.missing, inside.faults, inside.parts![0]!.unproved], [null, [], undefined]);
  });
});
