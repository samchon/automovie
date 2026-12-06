import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { armPlannerAuthored } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerPlayback";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { prepareHumanArmFrame } from "../kinematics/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../kinematics/prepareHumanArmSetup";
import type { IAdmittedHumanArmTrajectory } from "../solver/IAdmittedHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "../solver/prepareAdmittedHumanArmTrajectory";
import type { IProblem } from "./IProblem";
import { solve } from "./solve";

/** The film's frame rate, frames a second. */
const FPS: number = 30;

/** The fixed wrist pace the laid path is held to, metres a second. */
const PACE: number = 0.075;

/** The resting arm, clinical degrees. */
const REST: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [0, 25, 0],
  lower: [85, 0, -25],
  hand: [0, 10, 0],
};

interface IHeld {
  /** The distance the wrist travels between the two sites, metres. */
  wristTravel: number;
  /** Whether the slow clock admits the path. */
  slow: boolean;
  /** The laid fast path's refusal. */
  laid: IAdmittedHumanArmTrajectory["refused"];
  /** The planner's refusal of the fast clock. */
  refusal: AutoMovieMotionHumanRefusal | null;
}

describe("solve", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
  const base = { pose, others: [] };

  /**
   * A stationary shoulder whose wrist is held at the resting arm's site at the
   * second key and at a moved arm's site at the third, over a fast clock of two
   * frames and a slow one of ten seconds.
   */
  function held(side: AutoMovieHumanSide, arm: IAutoMovieMotionHumanArmClearance.IArm): IHeld {
    const setup = prepareHumanArmSetup(body, side);
    const encode = prepareEncodeHumanArm(setup);
    const place = prepareResolveHumanArmChain(setup)(prepareHumanArmFrame(setup, true)(base));
    const site = (at: IAutoMovieMotionHumanArmClearance.IArm): ISite => {
      const placed = place(encode(at));
      return { point: placed.wrist, contact: { x: 0, y: 0, z: 0 }, rotation: placed.hand, disc: 0.001 };
    };
    const from: ISite = site(REST);
    const to: ISite = site(arm);
    const problem = (times: readonly number[]): IProblem => ({
      body,
      times,
      bases: times.map(() => base),
      arms: [{ side, rest: REST, sites: [undefined, from, to] }],
      ratio: (seconds: number): number =>
        Math.max(0, Math.min(1, (seconds - times[0]!) / (times[1]! - times[0]!))),
    });
    const lay = (times: readonly number[]): IAdmittedHumanArmTrajectory =>
      prepareAdmittedHumanArmTrajectory(problem(times), [[undefined, REST, arm]], 1, () => PACE);
    const fast: readonly number[] = [0, 1 / FPS, 2 / FPS];
    const laid: IAdmittedHumanArmTrajectory = lay(fast);
    return {
      wristTravel: Math.hypot(
        to.point.x - from.point.x,
        to.point.y - from.point.y,
        to.point.z - from.point.z,
      ),
      slow: lay([0, 5, 10]).admitted,
      laid: laid.refused,
      refusal: captureRefusal(AutoMovieMotionHumanRefusal, () =>
        solve(problem, fast, laid, undefined, true),
      ),
    };
  }

  /** The longer frame-aligned duration a refusal of the fast clock asks for. */
  function minimum(refusal: AutoMovieMotionHumanRefusal | null): number {
    assert.equal(refusal?.kind, "reach");
    assert.equal(refusal?.axis, "duration");
    assert.equal(refusal?.value, 2 / FPS);
    const feasible = refusal?.feasible;
    assert.ok(feasible?.kind === "range" && feasible.unit === "s" && feasible.minimum !== null);
    const seconds: number = feasible.minimum;
    assert.ok(seconds > 2 / FPS);
    assert.ok(nclose(seconds * FPS, Math.round(seconds * FPS)));
    return seconds;
  }

  test("asks a quick elbow change for the time its wrist travel needs", () => {
    const strike: IHeld = held("left", { ...REST, lower: [105, 0, -25] });
    assert.ok(strike.slow);
    assert.equal(strike.laid, "speed");
    assert.ok(strike.wristTravel > 0.02);
    assert.ok(minimum(strike.refusal) >= strike.wristTravel / PACE);
  });

  test("asks a quick turn of the hand about a fixed wrist for more time", () => {
    const tip: IHeld = held("right", { ...REST, hand: [25, 10, 0] });
    assert.ok(tip.slow);
    assert.equal(tip.laid, "speed");
    // The wrist stays put: the fingertip's pace alone refuses the clock.
    assert.ok(nclose(tip.wristTravel, 0, 1e-12));
    minimum(tip.refusal);
  });

  /*
   * Two arms hold their wrists on sites that slide 6 cm along +X over 18
   * frames, past a marker solid; the right arm's authored elbow overshoots at
   * frame 9. The right site is world-fixed to the slide, or carried by the
   * left forearm.
   */
  for (const target of ["partner", "forearm"] as const)
    test(`repairs a paired route refused for speed on its own clock: ${target} site`, () => {
      const sides = ["right", "left"] as const;
      const arms = sides.map((side) => armPlannerAuthored(body, side, false));
      const overshot: IAutoMovieMotionHumanArmClearance.IArm = { ...REST, lower: [89, 0, -25] };
      const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const intervals: number = 18;
      const spike: number = 9;
      const grid: number[] = Array.from({ length: intervals + 1 }, (_, i) => i / FPS);
      const end: number = grid[intervals]!;
      const pace: number = 0.2;
      const disc: number = 0.03;
      const slide = (t: number): IAutoMovieVector3 => ({ ...zero, x: (0.06 * t) / end });
      const frames = arms.map((arm) => arm.place(arm.base())(arm.encode(REST)));
      const [right, left] = frames as [(typeof frames)[0], (typeof frames)[0]];
      const on: ISite["on"] =
        target === "forearm"
          ? {
              arm: 1,
              owner: "lower",
              point: AutoMovieEngineQuaternion.rotateVector(
                AutoMovieEngineQuaternion.inverse(left.lower),
                AutoMovieEngineVector3.subtract(right.wrist, left.elbow),
              ),
            }
          : undefined;
      const marker: IAutoMovieVector3 = {
        x: (right.wrist.x + left.wrist.x) / 2,
        y: (right.wrist.y + left.wrist.y) / 2,
        z: Math.max(right.wrist.z, left.wrist.z) + 0.25,
      };
      const base = (t: number): IHumanArmBase => ({
        ...arms[0]!.base(slide(t)),
        externals: [
          {
            subject: target === "partner" ? "partner" : "ringStand",
            part: "clearanceMarker",
            rigid: true,
            pose: {
              position: AutoMovieEngineVector3.add(marker, slide(t)),
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            shapes: [
              {
                id: "clearance-marker",
                kind: "sphere",
                material: "wood",
                radius: 0.04,
                transform: { position: zero, rotation: AutoMovieEngineQuaternion.identity() },
              },
            ],
          },
        ],
      });
      const site = (a: number, t: number): ISite =>
        a === 0 && on !== undefined
          ? { point: right.wrist, contact: zero, disc, on }
          : {
              point: AutoMovieEngineVector3.add(frames[a]!.wrist, slide(t)),
              rotation: frames[a]!.hand,
              contact: zero,
              disc,
            };
      const problem = (times: readonly number[]): IProblem => ({
        body,
        times,
        bases: times.map(base),
        arms: sides.map((side, a) => ({
          side,
          rest: REST,
          guess: REST,
          sites: times.map((t) => site(a, t)),
        })),
        ratio: () => 1,
      });
      const whole: IProblem = problem(grid);

      // The overshoot stays inside its site's disc but outruns the pace.
      const before = arms[0]!.place(base(grid[spike - 1]!))(arms[0]!.encode(REST)).wrist;
      const after = arms[0]!.place(base(grid[spike]!))(arms[0]!.encode(overshot)).wrist;
      assert.ok(AutoMovieEngineVector3.distance(before, after) * FPS > pace);
      assert.ok(
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(right.wrist, slide(grid[spike]!)),
          after,
        ) < disc,
      );
      const laid: IAdmittedHumanArmTrajectory = prepareAdmittedHumanArmTrajectory(
        whole,
        [grid.map((_, i) => (i === spike ? overshot : REST)), grid.map(() => REST)],
        1,
        () => pace,
      );
      assert.equal(laid.refused, "speed");

      // The offending frame lies between two knots; the solve recovers the
      // grasp on the authored clock without another solution handed to it.
      const solved = solve(problem, [0, 6, 12, intervals].map((i) => grid[i]!), laid);
      const clock: readonly number[] = solved.state.times;
      assert.ok(nclose(clock[0]!, grid[0]!, 1e-12));
      assert.ok(nclose(clock[clock.length - 1]!, end, 1e-12));
      const wrists: IAutoMovieVector3[][] = grid.map((t, k) => {
        const placed = arms.map((arm, a) =>
          arm.place(whole.bases[k]!)(arm.encode(solved.trajectories[a]!(t))),
        );
        placed.forEach((value, a) => {
          const expected: IAutoMovieVector3 =
            a === 0 && on !== undefined
              ? AutoMovieEngineVector3.add(
                  placed[1]!.elbow,
                  AutoMovieEngineQuaternion.rotateVector(placed[1]!.lower, on.point),
                )
              : AutoMovieEngineVector3.add(frames[a]!.wrist, slide(t));
          assert.ok(
            AutoMovieEngineVector3.distance(value.wrist, expected) <= disc + 0.001,
            `${sides[a]} wrist at frame ${k}`,
          );
        });
        return placed.map(({ wrist }) => wrist);
      });
      // A carried site moves off the start: no stationary grasp could hold it.
      if (on !== undefined)
        assert.ok(AutoMovieEngineVector3.distance(wrists[intervals]![0]!, right.wrist) > disc + 0.001);
      for (let k: number = 1; k < grid.length; ++k)
        wrists[k]!.forEach((point, a) =>
          assert.ok(
            AutoMovieEngineVector3.distance(wrists[k - 1]![a]!, point) <=
              pace * (grid[k]! - grid[k - 1]!) + 1e-9,
            `${sides[a]} pace at frame ${k}`,
          ),
        );
      // Sites, ranges, swept clearance and C2 joins hold on playback.
      assert.deepEqual(armPlannerPlayback.model(whole, solved, () => pace), []);
    });
});
