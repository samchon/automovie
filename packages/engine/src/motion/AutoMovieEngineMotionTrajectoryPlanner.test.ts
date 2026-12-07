import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMotionTrajectoryPlanner } from "../index";

/* Plan a trajectory, failing the case on refusal. */
function plan(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (!result.success)
    throw new Error(`the trajectory is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

describe("AutoMovieEngineMotionTrajectoryPlanner.plan", (): void => {
  /**
   * The engine trajectory lays clothoids exactly, keeps curvature continuous where a
   * transition asks, and publishes the jumps that remain (#4329, K6 and G12).
   *
   * Scenarios:
   *
   * 1. Failing before G12: a 10 m straight into a 90 degree left turn of radius 8 m
   *    steps from 0 to 1/8 1/m at the join, and the plan publishes that step.
   * 2. With a 4 m transition the same trajectory has no step; one-sided samples 1 mm
   *    apart around every second differ in curvature by no more than the
   *    easement's rate over 2 mm; `|dκ/ds|` stays within `(1/8) / 4`; the legs
   *    keep their lengths and the trajectory its 90 degree heading change.
   * 3. A clothoid from straight to 1/10 1/m over 20 m ends where the Fresnel
   *    integrals put it, `A (S(L/A), C(L/A))` with `A = sqrt(π R L)`, summed by
   *    their power series, facing `L / 2R` radians round.
   * 4. Translating the start translates every placement, and mirroring every turn
   *    mirrors X about the start line.
   * 5. Knots strictly increase from the start to the end; states read in shuffled
   *    order give the same bits.
   * 6. A transition longer than a leg can give is refused with the longest that
   *    fits; a timed trajectory reports the knots where its cubic pieces meet with
   *    different curvature.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Plans trajectories through the public owner and samples their states; a curvature jump left by a transition, a step not published, a clothoid misplaced, a heading or length changed by easing, a broken symmetry or an order-dependent read is caught.
   * @evidence contracts/development/testing.md#independent-expectations The clothoid's end is computed from the Fresnel power series (DLMF 7.6.4 and 7.6.6), independent of the code's quadrature; the step size, the easement rate and the preserved heading follow from the trajectory's numbers by hand.
   * @evidence contracts/development/common.md#meaningful-documentation Names each trajectory, the failing-before case for G12 and the invariants checked after easing.
   */
  test("the engine trajectory lays clothoids exactly, keeps curvature continuous where a transition asks, and publishes the jumps that remain (#4329, K6 and G12)", (): void => {
    const findings: string[] = [];
    function close(a: number, b: number, eps: number, what: string): void {
      if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
    }
    function plan(
      trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    ): IAutoMovieMotionTrajectory.IPlan {
      const result: IAutoMovieMotionTrajectory.IResult =
        AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
      if (!result.success) throw new Error(`${result.axis}: ${result.reason}`);
      return result.plan;
    }
    function heading(state: IAutoMovieMotionTrajectory.IState): number {
      const q: IAutoMovieQuaternion = state.placement.rotation;
      return (2 * Math.atan2(q.y, q.w) * 180) / Math.PI;
    }
    const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 10 },
        { kind: "turn", radius: 8, angle: 90 },
        { kind: "straight", length: 10 },
      ],
      cruise: 3,
      acceleration: 1,
      deceleration: 1,
    };

    // 1. The step G12 names.
    const stepped: IAutoMovieMotionTrajectory.IPlan = plan(trajectory);
    if (stepped.steps.length !== 2)
      findings.push(`${stepped.steps.length} steps, not 2`);
    else {
      close(stepped.steps[0]!.before, 0, 0, "step before");
      close(stepped.steps[0]!.after, 1 / 8, 0, "step after");
      close(stepped.steps[0]!.distance, 10, 0, "step distance");
    }
    const join: number = stepped.when(10);
    close(
      stepped.at(join + 1e-6).curvature - stepped.at(join - 1e-6).curvature,
      1 / 8,
      0,
      "an uneased join steps the curvature",
    );

    // 2. The transition.
    const eased: IAutoMovieMotionTrajectory.IPlan = plan({
      ...trajectory,
      transition: 4,
    });
    if (eased.steps.length !== 0) findings.push("an eased trajectory still steps");
    close(eased.length, stepped.length, 1e-12, "easing keeps the length");
    for (const [k, span] of eased.legSpans.entries())
      close(
        span.span,
        stepped.legSpans[k]!.span,
        1e-12,
        `leg ${k} keeps its length`,
      );
    close(
      heading(eased.at(eased.end)),
      heading(stepped.at(stepped.end)),
      1e-9,
      "easing keeps the heading change",
    );
    const bound: number = 1 / 8 / 4;
    for (let k: number = 1; k < 400; k++) {
      const t: number = (eased.end * k) / 400;
      const left: IAutoMovieMotionTrajectory.IState = eased.at(t - 1e-3 / 3);
      const right: IAutoMovieMotionTrajectory.IState = eased.at(t + 1e-3 / 3);
      const travelled: number = right.distance - left.distance;
      if (
        Math.abs(right.curvature - left.curvature) >
        bound * travelled * 1.001 + 1e-15
      )
        findings.push(`curvature jumps at ${t} s`);
      if (Math.abs(eased.at(t).curvatureRate) > bound * (1 + 1e-12))
        findings.push(`curvature turns too fast at ${t} s`);
    }
    if (eased.easements.length !== 4)
      findings.push(`${eased.easements.length} easements, not 4`);

    // 3. A clothoid against the Fresnel series.
    const R: number = 10;
    const L: number = 20;
    const spiral: IAutoMovieMotionTrajectory.IPlan = plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "clothoid", length: L, curvature: 1 / R }],
      cruise: 2,
      startSpeed: 2,
      endSpeed: 2,
    });
    const A: number = Math.sqrt(Math.PI * R * L);
    function fresnel(t: number): { C: number; S: number } {
      let C: number = 0;
      let S: number = 0;
      let factorial: number = 1;
      for (let n: number = 0; n < 30; n++) {
        // (π/2)^m t^(2m+1) / (m! (2m+1)), alternating in pairs, m = 2n for C and 2n + 1 for S.
        const m: number = 2 * n;
        factorial *= n === 0 ? 1 : (m - 1) * m;
        C +=
          ((-1) ** n * (Math.PI / 2) ** m * t ** (2 * m + 1)) /
          (factorial * (2 * m + 1));
        S +=
          ((-1) ** n * (Math.PI / 2) ** (m + 1) * t ** (2 * m + 3)) /
          (factorial * (m + 1) * (2 * m + 3));
      }
      return { C, S };
    }
    const { C, S }: { C: number; S: number } = fresnel(L / A);
    const end: IAutoMovieMotionTrajectory.IState = spiral.at(spiral.end);
    close(end.placement.translation.x, A * S, 1e-12, "clothoid end X");
    close(end.placement.translation.z, A * C, 1e-12, "clothoid end Z");
    close(
      heading(end),
      ((L / (2 * R)) * 180) / Math.PI,
      1e-10,
      "clothoid end heading",
    );
    close(end.curvature, 1 / R, 1e-15, "clothoid end curvature");
    close(
      spiral.at(spiral.end / 2).curvatureRate,
      1 / (R * L),
      1e-15,
      "clothoid rate",
    );

    // 4. Translation and mirror.
    const moved: IAutoMovieMotionTrajectory.IPlan = plan({
      ...trajectory,
      transition: 4,
      start: { x: 5, z: -3, heading: 0 },
    });
    const mirror: IAutoMovieMotionTrajectory.IPlan = plan({
      ...trajectory,
      transition: 4,
      legs: [
        { kind: "straight", length: 10 },
        { kind: "turn", radius: 8, angle: -90 },
        { kind: "straight", length: 10 },
      ],
    });
    for (let k: number = 0; k <= 30; k++) {
      const t: number = (eased.end * k) / 30;
      const a: IAutoMovieVector3 = eased.at(t).placement.translation;
      const b: IAutoMovieVector3 = moved.at(t).placement.translation;
      const c: IAutoMovieVector3 = mirror.at(t).placement.translation;
      close(b.x - a.x, 5, 1e-12, `translated X at ${t}`);
      close(b.z - a.z, -3, 1e-12, `translated Z at ${t}`);
      close(c.x, -a.x, 1e-12, `mirrored X at ${t}`);
      close(c.z, a.z, 1e-12, `mirrored Z at ${t}`);
      close(
        mirror.at(t).curvature,
        -eased.at(t).curvature,
        0,
        `mirrored curvature at ${t}`,
      );
    }

    // 5. Knots and determinism.
    for (const p of [stepped, eased, spiral]) {
      if (p.knots[0] !== 0 || p.knots[p.knots.length - 1] !== p.end)
        findings.push("knots do not span the trajectory");
      for (let k: number = 1; k < p.knots.length; k++)
        if (!(p.knots[k]! > p.knots[k - 1]!))
          findings.push("knots do not increase");
    }
    const times: number[] = [7.7, 0.4, 12.9, 3.3, 9.1];
    assert.deepEqual(times.map((t: number): IAutoMovieMotionTrajectory.IState => eased.at(t)), [...times]
        .reverse()
        .map((t: number): IAutoMovieMotionTrajectory.IState => eased.at(t))
        .reverse(), "trajectory states read bit for bit in any order");

    // 6. Refusal and timed steps.
    const refused: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.plan({
        ...trajectory,
        legs: [
          { kind: "straight", length: 1 },
          { kind: "turn", radius: 8, angle: 90 },
        ],
        transition: 4,
      });
    if (refused.success || refused.axis !== "trajectory.transition")
      findings.push("a transition longer than a leg was planned");
    else
      close(refused.feasible!.maximum!, 2, 0, "the longest transition that fits");
    const timed: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.timed([
        { time: 0, x: 0, z: 0 },
        { time: 1, x: 0, z: 2 },
        { time: 2, x: 2, z: 3 },
        { time: 3, x: 5, z: 3 },
      ]);
    if (!timed.success) findings.push("the timed trajectory was refused");
    else {
      if (timed.plan.steps.length === 0)
        findings.push("a timed trajectory hides its knot steps");
      for (const step of timed.plan.steps)
        if (step.before === step.after)
          findings.push(`a step at ${step.time} s does not step`);
    }

    assert.deepEqual(findings, [], "trajectories lay and ease as their contract states");
  });

  /**
   * A trajectory's jerk cap ramps every change of acceleration over the window its
   * greatest step asks, by averaging the trapezoid profile over that window, so
   * acceleration is continuous and every distance kept.
   *
   * Scenarios, for a 40 m trajectory from rest with acceleration 2, braking 3, cruise
   * 6 m/s and a jerk cap of 6 m/s³, so the window is `τ = 3 / 6` s:
   *
   * 1. Over the first window the acceleration rises linearly, `2 (t − t0) / τ`, with
   *    the state's jerk `2 / τ`, and afterwards holds at 2 with no jerk until the
   *    next step; the uncapped trajectory reports no jerk.
   * 2. Acceleration never jumps: across every millisecond it changes by at most the
   *    cap's `6 × 0.001` m/s², and the jerk read by central differences of the
   *    speed stays within the cap.
   * 3. The entity sets off at the trajectory's start, covers the same 40 m and comes to
   *    rest `τ` after the trapezoid would; the `stop` instant is there and the
   *    plan publishes no constant-acceleration profile.
   * 4. A turn's start instant is the second the averaged motion reaches the turn.
   * 5. A start or end in motion, a non-positive cap and a pause shorter than the
   *    window are refused at their fields.
   * 6. Without a cap the plan is the trapezoid's.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the trajectory, the cap and window and the six behaviours: the first ramp, continuity under the cap, start, distance and arrival, a mapped instant, the refusals and the uncapped default.
   * @evidence contracts/development/testing.md#behavioral-verification Plans real trajectories through `AutoMovieEngineMotionTrajectoryPlanner.plan` and reads only their states, instants and refusals.
   * @evidence contracts/development/testing.md#independent-expectations The ramp `2 (t − t0) / τ`, the window `3 / 6` s, the arrival `τ` late and the jerk bound come from the filter's closed form; a stepped acceleration, a lost distance or an early arrival fails them.
   */
  test("a trajectory's jerk cap ramps every change of acceleration over the window its greatest step asks, by averaging the trapezoid profile over that window, so acceleration is continuous and every distance kept", (): void => {
    const base: IAutoMovieMotionTrajectory.ITrajectory = {
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 15 },
        { kind: "turn", radius: 20, angle: 40 },
        { kind: "straight", length: 40 - 15 - (20 * 40 * Math.PI) / 180 },
      ],
      cruise: 6,
      acceleration: 2,
      deceleration: 3,
      time: 1,
      transition: 4,
    };
    const trapezoid: IAutoMovieMotionTrajectory.IPlan = plan(base);
    const capped: IAutoMovieMotionTrajectory.IPlan = plan({ ...base, jerk: 6 });
    const tau: number = 3 / 6;
    const t0: number = 1;

    // 1. The first ramp.
    for (const share of [0.25, 0.5, 0.75]) {
      assert.ok(nclose(capped.at(t0 + share * tau).acceleration, 2 * share, 1e-9), `ramp at ${share}`);
      assert.ok(nclose(capped.at(t0 + share * tau).jerk, 2 / tau, 1e-9), `jerk on the ramp at ${share}`);
    }
    assert.ok(nclose(capped.at(t0 + 1.5 * tau).acceleration, 2, 1e-9) &&
        capped.at(t0 + 1.5 * tau).jerk === 0, "holds after the ramp");
    assert.ok(trapezoid.at(t0 + 0.25 * tau).jerk === 0, "no jerk without a cap");

    // 2. Continuity and the cap.
    const dt: number = 1e-3;
    let jump: number = 0;
    let jerk: number = 0;
    for (let t: number = t0 - 0.1; t <= capped.end + 0.1; t += dt) {
      jump = Math.max(
        jump,
        Math.abs(capped.at(t + dt).acceleration - capped.at(t).acceleration),
      );
      const h: number = 1e-4;
      jerk = Math.max(
        jerk,
        Math.abs(
          (capped.at(t + h).speed -
            2 * capped.at(t).speed +
            capped.at(t - h).speed) /
            (h * h),
        ),
      );
    }
    assert.ok(jump <= 6 * dt * (1 + 1e-6), "acceleration never jumps");
    assert.ok(jerk <= 6 * (1 + 1e-3), `jerk within the cap (${jerk})`);

    // 3. Start, distance, end.
    assert.equal(capped.at(t0).distance, 0, "sets off at the start");
    assert.ok(nclose(capped.at(capped.end).distance, trapezoid.length, 1e-9), "keeps the distance");
    assert.ok(nclose(capped.end, trapezoid.end + tau, 1e-12) &&
        capped.at(capped.end).speed === 0, "comes to rest a window later");
    const stop: IAutoMovieMotionTrajectory.IPlanInstant = capped.instants.find(
      (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
        instant.label === "stop",
    )!;
    assert.ok(nclose(stop.time, capped.end, 1e-6), "the stop instant");
    assert.equal(capped.profile, null, "no trapezoid profile");

    // 4. The turn's start.
    const turn: IAutoMovieMotionTrajectory.IPlanInstant = capped.instants.find(
      (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
        instant.label === "turn2Start",
    )!;
    const turnFrom: number = trapezoid.at(
      trapezoid.instants.find(
        (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
          instant.label === "turn2Start",
      )!.time,
    ).distance;
    assert.ok(nclose(capped.at(turn.time).distance, turnFrom, 1e-6), "the turn starts where the averaged motion reaches it");

    // 5. Refusals.
    for (const [name, trajectory, axis] of [
      [
        "moving start",
        { ...base, jerk: 6, startSpeed: 1 },
        "trajectory.startSpeed",
      ],
      ["moving end", { ...base, jerk: 6, endSpeed: 1 }, "trajectory.endSpeed"],
      ["zero cap", { ...base, jerk: 0 }, "trajectory.jerk"],
      [
        "short pause",
        {
          ...base,
          legs: [
            { kind: "straight", length: 15, pause: 0.2 },
            { kind: "straight", length: 15 },
          ],
          speeds: [0, 0],
          jerk: 6,
        },
        "trajectory.legs[0].pause",
      ],
    ] as const) {
      const result: IAutoMovieMotionTrajectory.IResult =
        AutoMovieEngineMotionTrajectoryPlanner.plan(
          trajectory as IAutoMovieMotionTrajectory.ITrajectory,
        );
      assert.ok(!result.success && result.axis === axis, `${name} is refused`);
    }

    // 6. Without a cap.
    assert.ok(trapezoid.profile !== null && trapezoid.at(t0 + 0.1).acceleration === 2, "the trapezoid has its own profile");
  });
});

describe("AutoMovieEngineMotionTrajectoryPlanner.timed", (): void => {
  /**
   * A timed trajectory's state carries the curvature's second rate along the path and
   * the jerk along it, read from its cubic path in closed form.
   *
   * Scenarios, for a timed trajectory bending left through four samples:
   *
   * 1. Inside each interval, `curvatureSecond` equals the change of `curvatureRate`
   *    per metre of distance across a few microseconds.
   * 2. There, `jerk` equals the change of `acceleration` per second across the same
   *    microseconds.
   * 3. Before the trajectory begins and after it ends, the jerk is 0.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the timed trajectory, the two derivatives and the rest outside it.
   * @evidence contracts/development/testing.md#behavioral-verification Plans a real timed trajectory through `AutoMovieEngineMotionTrajectoryPlanner.timed` and reads only its states.
   * @evidence contracts/development/testing.md#independent-expectations Each closed form is held to the central difference of the quantity it differentiates, read from the same plan's published states; a wrong sign, a missing term or a per-second rate read as per-metre fails them.
   */
  test("a timed trajectory's state carries the curvature's second rate along the path and the jerk along it, read from its cubic path in closed form", (): void => {
    const result: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.timed([
        { time: 0, x: 0, z: 0 },
        { time: 2, x: 0.5, z: 4 },
        { time: 4, x: 2.5, z: 7.5 },
        { time: 6, x: 6, z: 9.5 },
      ]);
    if (!result.success) throw new Error(result.reason);
    const plan: IAutoMovieMotionTrajectory.IPlan = result.plan;
    // A central difference over ±h errs by h² / 6 times the third derivative,
    // 1e-10 / 6 · M for M of order one on this smooth cubic, and rounding adds
    // about 2 ε |f| / (2h), 1e-11 for f of order one; the bound of 1e-7
    // relative clears both by three decades, while a missing term or a wrong
    // sign misses it by order one. (The cubic's jerk vector is constant per
    // interval, but the jerk along the path is the speed's second rate, which
    // is not, so the difference is the oracle.)
    const h: number = 1e-5;
    for (const seconds of [0.7, 1.3, 2.6, 3.4, 4.5, 5.2]) {
      const before: IAutoMovieMotionTrajectory.IState = plan.at(seconds - h);
      const now: IAutoMovieMotionTrajectory.IState = plan.at(seconds);
      const after: IAutoMovieMotionTrajectory.IState = plan.at(seconds + h);
      const second: number =
        (after.curvatureRate - before.curvatureRate) /
        (after.distance - before.distance);
      assert.ok(nclose(now.curvatureSecond, second, 1e-7 * Math.max(1, Math.abs(second))), `curvature second rate at ${seconds}`);
      const jerk: number = (after.acceleration - before.acceleration) / (2 * h);
      assert.ok(nclose(now.jerk, jerk, 1e-7 * Math.max(1, Math.abs(jerk))), `jerk at ${seconds}`);
    }
    assert.equal(plan.at(-1).jerk, 0, "no jerk before the trajectory");
    assert.equal(plan.at(7).jerk, 0, "no jerk after the trajectory");
  });
});
