import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { turnsOfFlight } from "../flight-timing/turnsOfFlight";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";
import { turnGoals } from "./turnGoals";
import { turnsOfTarget } from "./turnsOfTarget";

const OPEN = { type: "open" } as const;
const { angle } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The wish that a frame is turned by some degrees about +Y at a moment, behind some whole turns. */
const turns = (body: string, frame: string | undefined, at: string, degrees: number, count: number, up: number = 1): IAutoMovieStagingStatement => ({
  type: "goal", id: "turns", when: { type: "moment", at: atMoment(at) },
  aim: {
    type: "frame", in: TRIAL_WORLD, frame: onBody(body, frame),
    hold: { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: { type: "held", value: degrees }, turnZ: OPEN },
    turns: { axis: { x: 0, y: up, z: 0 }, count },
  },
});

/** Two hinges about +Y, one behind the other, each with a range to both sides. */
const spindle = (ranges: readonly [number, number]): IAutoMovieRig => {
  const rig: IAutoMovieRig = createReachRig("spindle", ["y", "y"], 1, 0);
  return {
    ...rig,
    joints: rig.joints!.map((joint, index) =>
      joint.motion.type !== "axes"
        ? joint
        : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -ranges[index]!, most: ranges[index]! } })) } },
    ),
  };
};

const PART: number = 30;
const spin = (ranges: readonly [number, number], count: number, up?: number): ReturnType<typeof turnsOfTarget> => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "spins", end: atMoment("end"),
    bodies: [placeBody("spindle", spindle(ranges), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 4), turns("spindle", "tip", "end", PART, count, up)],
  };
  return withTimed(staging, (timed: ITimed) => {
    const start: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    const { targets: [target] } = leadTargets(timed, start, 0);
    const from: IAutoMovieResolvedPose = valueOf(
      readPose({ passes: timed.passes, staging: timed.staging, pieces: start.pieces, bodies: [0], second: 0, side: "right" }),
    );
    return turnsOfTarget(timed, start, target!, from, target!.knot.pose);
  });
};
const valuesOf = ({ value }: ReturnType<typeof turnsOfTarget>): readonly number[] => [...value.bodies[0]!.values];

describe("Whole turns on the way to a wanted attitude", (): void => {
  test("a stronger zero count keeps the hinges at rest in either declaration order", () => {
    const strong = { ...turns("spindle", "tip", "end", 0, 0), id: "stay", rank: 1 };
    const weak = { ...turns("spindle", "tip", "end", 0, 1), id: "spin", rank: 2 };
    for (const goals of [[strong, weak], [weak, strong]])
      withTimed({
        ...TRIAL_SETTING, id: "priority", end: atMoment("end"),
        bodies: [placeBody("spindle", spindle([500, 170]), {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 4), ...goals],
      }, (timed) => {
        const { pieces } = valueOf(layBase(timed));
        const pose = valueOf(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second: 4, side: "left",
        }));
        const missed: unknown[] = [];
        const answer = turnGoals({
          ...timed, passes: { ...timed.passes, tell: (finding) => { missed.push(finding.value); } },
        }, { pieces }, {
          second: 4, statements: [2, 3], open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
        }, [], pose);
        assert.deepEqual([...answer.bodies[0]!.values], [0, 0]);
        assert.deepEqual(missed, [1]);
      });
  });

  test("the joints turn by the count beside the part that remains, either way about the axis", (): void => {
    for (const [count, up] of [[2, 1], [-3, 1], [2, -1], [0, 1]] as const) {
      const answer = spin([2000, 170], count, up);
      assert.ok(answer.success);
      const [first, second] = valuesOf(answer) as [number, number];
      near(first + second, PART + 360 * up * count, angle, `${count} turns about ${up}`);
      assert.ok(Math.abs(second) <= 170);
    }
  });

  test("what one joint has no room for goes into the next one", (): void => {
    const answer = spin([500, 500], 2);
    assert.ok(answer.success);
    const values: readonly number[] = valuesOf(answer);
    near(values[0]! + values[1]!, PART + 720, angle, "both together");
    for (const value of values) assert.ok(Math.abs(value) <= 500, `${value} degrees`);
  });

  test("turns for which no joint has room are told with their number", (): void => {
    const answer = spin([1000, 170], 5);
    assert.ok(!answer.success);
    const [first, second] = valuesOf(answer) as [number, number];
    near(first + second, PART + 360 * 2, angle, "the turns that it makes");
    assert.deepEqual(
      answer.errors.map(({ kind, segments, value }) => [kind, segments, value]),
      [["missed", ["statements", 2, "aim", "turns", "count"], 3]],
    );
  });
});

describe("Whole turns in a flight", (): void => {
  const CRATE: number = 1;
  const fly = (statements: readonly IAutoMovieStagingStatement[]) =>
    withTimed(createDrive(statements), (timed) =>
      valueOf(turnsOfFlight(timed, { pieces: valueOf(layBase(timed)).pieces }, CRATE, { start: 0, end: 4 })),
    );

  test("the root makes those that a goal states within it, and none without a goal", (): void => {
    assert.equal(fly([]), null);
    for (const at of ["half", "end"]) {
      const { axis, count } = fly([turns("crate", undefined, at, 0, 3)])!;
      assert.equal(count, 3);
      near(axis.y, 1, 1e-12, "the axis");
    }
    assert.equal(fly([turns("crate", undefined, "end", 0, 0)]), null);
  });

  test("each distinct pose is read once and one sweep tells the axes of all hinges", (): void => {
    const work = (frame: string | undefined, at: string) => withTimed({
      ...TRIAL_SETTING, id: "flight", end: atMoment("end"),
      bodies: [placeBody("spindle", spindle([500, 500]))],
      statements: [momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), turns("spindle", frame, at, 0, 3)],
    }, (timed: ITimed) => {
      const { pieces } = valueOf(layBase(timed));
      let reads = 0;
      let sweeps = 0;
      const observed = pieces.map((piece): IAutoMovieResolvedPieces => ({
        ...piece,
        // A pose asks once which links are off, however many joints it reads.
        get parted(): NonNullable<IAutoMovieResolvedPieces["parted"]> {
          ++reads;
          return piece.parted ?? [];
        },
      }));
      const turn = valueOf(turnsOfFlight({
        ...timed,
        passes: {
          ...timed.passes,
          sweepTree: (props) => {
            ++sweeps;
            return timed.passes.sweepTree(props);
          },
        },
      }, { pieces: observed }, 0, { start: 0, end: 4 }));
      assert.equal(turn?.count, 3);
      near(turn!.axis.y, 1, 1e-12, "the axis");
      return { reads, sweeps };
    });
    assert.deepEqual([work(undefined, "end"), work("h0Link", "half"), work("tip", "end")], [
      { reads: 2, sweeps: 1 },
      { reads: 3, sweeps: 1 },
      { reads: 2, sweeps: 1 },
    ]);
  });
});
