import {
  AutoMovieEngineComposition,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieScheduleEntry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { proximityDisplayFixture } from "../../../../tooling/test-runner/src/support/motions/perform/proximityDisplayFixture";

/**
 * Stops a turning display on the first contact of its off-axis pelvis site.
 *
 * Scenarios:
 *
 * 1. A turn with world translation enters a world gate visible at 24 Hz.
 * 2. A second gate opens and closes between grid seconds. A later partner
 *    reaches the held site at the time predicted by the committed stop.
 * 3. An initial overlap cuts at entry and a remote gate leaves the turn full.
 * 4. The same displayed root and pelvis site are read forward and backward.
 * 5. A cubic yaw reaches a sub-grid gate. A cubic pitch still uses the
 *    sampled schedule and leaves an invisible gate open.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the visible and sub-grid entries, later partner, and boundary cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads public performance schedules, poses and displayed sites.
 * @evidence contracts/development/testing.md#independent-expectations Derives the first entry from the circular chord and vertical rise and the later partner's contact from a linear chord to the held site.
 */
export async function test_motions_perform_rotating_proximity_stop(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const actor = proximityDisplayFixture.performer(body, "turn", 0);
  const partner = proximityDisplayFixture.performer(body, "partner", 1);
  const turn = prepareTurn(actor.subject);
  const seed: string = "rotating-proximity-stop";
  const free = new AutoMovieMotionHumanPerformance({
    composition: turn.node,
    performers: [actor],
    seed,
  });
  const freeSeat = proximityDisplayFixture.seat(free, actor.subject);
  const origin: IAutoMovieVector3 = freeSeat(0);
  const pivot: IAutoMovieVector3 = free.pose(actor.subject)(
    0,
  ).root!.translation;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    origin,
    pivot,
  );
  const lever: number = Math.hypot(offset.x, offset.z);
  TestValidator.predicate(
    "the site turns about an off-axis lever",
    lever > 0.01,
  );

  function at(time: number, angle: number = YAW_RATE * time): IAutoMovieVector3 {
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return {
      x: pivot.x + cosine * offset.x + sine * offset.z,
      y: origin.y + RISE * time,
      z: pivot.z - sine * offset.x + cosine * offset.z,
    };
  }

  const lateStart: number = 5 / 8;
  const partnerDistance: number = 1 / 2;
  const follow = proximityDisplayFixture.travel(partner.subject, 1, -1).until({
    type: "proximity",
    proximity: {
      effector: "seat",
      target: { kind: "person", subject: actor.subject, region: "seat" },
      distance: partnerDistance,
    },
  });
  for (const { center, half, onGrid } of [
    { center: 1 / 4, half: 1 / 64, onGrid: true },
    { center: 11 / 48, half: 1 / 192, onGrid: false },
  ]) {
    const target: IAutoMovieVector3 = at(center);
    // Distance to the gate center increases strictly with |t - center|
    // throughout this turn. Its two components are the rise and planar chord.
    const distance: number = Math.hypot(
      RISE * half,
      2 * lever * Math.sin((Math.abs(YAW_RATE) * half) / 2),
    );
    const expected: number = center - half;
    const grid: readonly number[] = Array.from(
      { length: 13 },
      (_, i): number => i / 24,
    );
    const visible: boolean = grid.some(
      (t): boolean =>
        AutoMovieEngineVector3.distance(freeSeat(t), target) <= distance,
    );
    TestValidator.equals(
      "actual free display at the old grid seconds",
      visible,
      onGrid,
    );
    TestValidator.predicate(
      "the moving display reaches the analytic gate center",
      vclose(freeSeat(center), target, POSE_TOLERANCE),
    );

    const cut = worldGate(turn, target, distance);
    const performance = new AutoMovieMotionHumanPerformance({
      composition: onGrid
        ? cut.node
        : AutoMovieEngineComposition.sequence(
            cut,
            AutoMovieEngineComposition.at(actor.subject, follow, lateStart),
          ),
      performers: onGrid ? [actor] : [actor, partner],
      seed,
    });
    const entry: IAutoMovieScheduleEntry = performance.schedule.entries[0]!;
    TestValidator.predicate(
      "the turning action cuts at the earliest entry",
      entry.cut !== undefined && nclose(entry.end, expected, TIME_TOLERANCE),
    );
    expectDisplay(performance, free, actor.subject, entry.end);

    if (!onGrid) {
      function expectedPartnerTime(site: IAutoMovieVector3): number {
        return (
          lateStart +
          1 +
          origin.x -
          site.x -
          Math.sqrt(
            partnerDistance ** 2 -
              (origin.y - site.y) ** 2 -
              (origin.z - site.z) ** 2,
          )
        );
      }
      const heldTime: number = expectedPartnerTime(at(expected));
      const staleTime: number = expectedPartnerTime(at(DURATION));
      TestValidator.predicate(
        "the perceived free ending pose would change the candidate time",
        staleTime > DURATION + 1 / 4 && Math.abs(staleTime - heldTime) > 1e-3,
      );
      const late: IAutoMovieScheduleEntry = performance.schedule.entries[1]!;
      TestValidator.predicate(
        "the later partner uses the committed turning stop",
        late.cut !== undefined && nclose(late.end, heldTime, TIME_TOLERANCE),
      );
      TestValidator.predicate(
        "the displayed partner reaches the perceived held site",
        nclose(
          AutoMovieEngineVector3.distance(
            proximityDisplayFixture.seat(performance, actor.subject)(
              late.end - 1 / 4,
            ),
            proximityDisplayFixture.seat(performance, partner.subject)(late.end),
          ),
          partnerDistance,
          TIME_TOLERANCE,
        ),
      );
    }
  }

  for (const { target, stop, cut } of [
    { target: origin, stop: 0, cut: true },
    { target: { ...origin, y: origin.y - 1 }, stop: DURATION, cut: false },
  ]) {
    const performance = new AutoMovieMotionHumanPerformance({
      composition: worldGate(turn, target, 1 / 32).node,
      performers: [actor],
      seed,
    });
    const entry: IAutoMovieScheduleEntry = performance.schedule.entries[0]!;
    TestValidator.predicate(
      "initial overlap and a clear window retain their exact ends",
      (entry.cut !== undefined) === cut && entry.end === stop,
    );
    expectDisplay(performance, free, actor.subject, stop);
  }

  const center: number = 11 / 48;
  const half: number = 1 / 192;
  const before: number = center - half;
  const displaced: number = cubicYaw(center) - cubicYaw(before);
  for (const axis of ["yaw", "pitch"] as const) {
    const cubic = prepareTurn(actor.subject, axis);
    const uncut = new AutoMovieMotionHumanPerformance({
      composition: cubic.node,
      performers: [actor],
      seed,
    });
    const seat = proximityDisplayFixture.seat(uncut, actor.subject);
    const target: IAutoMovieVector3 =
      axis === "yaw" ? at(center, cubicYaw(center)) : seat(center);
    const gridGap: number = Math.min(...Array.from(
      { length: 13 },
      (_, i): number => AutoMovieEngineVector3.distance(seat(i / 24), target),
    ));
    const distance: number = axis === "yaw"
      ? Math.hypot(RISE * half, 2 * lever * Math.sin(Math.abs(displaced) / 2))
      : gridGap / 2;
    TestValidator.predicate(
      `the cubic ${axis} gate is inside the displayed path and outside the grid samples`,
      gridGap > distance && distance > 0 && vclose(seat(center), target, POSE_TOLERANCE),
    );
    const result = new AutoMovieMotionHumanPerformance({
      composition: worldGate(cubic, target, distance).node,
      performers: [actor],
      seed,
    });
    const entry: IAutoMovieScheduleEntry = result.schedule.entries[0]!;
    TestValidator.predicate(
      `the cubic ${axis} entry uses its admitted contact reader`,
      axis === "yaw"
        ? entry.cut !== undefined && nclose(entry.end, before, TIME_TOLERANCE)
        : entry.cut === undefined && entry.end === DURATION,
    );
    expectDisplay(result, uncut, actor.subject, entry.end);
  }
}

function expectDisplay(
  performance: AutoMovieMotionHumanPerformance,
  free: AutoMovieMotionHumanPerformance,
  subject: string,
  stop: number,
): void {
  const pose = performance.pose(subject);
  const freePose = free.pose(subject);
  const seat = proximityDisplayFixture.seat(performance, subject);
  const freeSeat = proximityDisplayFixture.seat(free, subject);
  const seconds: readonly number[] = [0, stop / 2, stop, DURATION];
  const forward = seconds.map((time) => ({
    root: pose(time).root!,
    seat: seat(time),
  }));
  for (const [index, time] of [...seconds.entries()].reverse()) {
    const root: IAutoMovieTransform = pose(time).root!;
    const point: IAutoMovieVector3 = seat(time);
    const freeTime: number = Math.min(time, stop);
    const expectedRoot: IAutoMovieTransform = freePose(freeTime).root!;
    TestValidator.predicate(
      "reverse playback preserves the display and holds its closing pose",
      vclose(root.translation, forward[index]!.root.translation, POSE_TOLERANCE) &&
        qclose(root.rotation, forward[index]!.root.rotation, POSE_TOLERANCE) &&
        vclose(point, forward[index]!.seat, POSE_TOLERANCE) &&
        vclose(root.translation, expectedRoot.translation, POSE_TOLERANCE) &&
        qclose(root.rotation, expectedRoot.rotation, POSE_TOLERANCE) &&
        vclose(point, freeSeat(freeTime), POSE_TOLERANCE),
    );
  }
}

function worldGate(
  turn: AutoMovieMotionHumanChain,
  at: IAutoMovieVector3,
  distance: number,
): AutoMovieMotionHumanChain {
  return turn.until({
    type: "proximity",
    proximity: {
      effector: "seat",
      target: { kind: "point", frame: "world", at },
      distance,
    },
  });
}

function cubicYaw(time: number): number {
  return -time - 2 * time ** 3;
}

function prepareTurn(
  subject: string,
  cubic?: "yaw" | "pitch",
): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(subject).play({
    name: "walk",
    anchor: subject,
    params: {},
    template(
      context: IAutoMovieMotionHumanActionContext,
    ): IAutoMovieMotionHumanPrepared {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "turn", length: DURATION, fixed: true }],
      });
      const entered: IAutoMovieMotionHumanPreparedPart =
        AutoMovieMotionHumanBase.entered(context, { phases });
      const { x, y, z }: IAutoMovieVector3 =
        context.entry.pose.root!.translation;
      const tracks = entered.tracks.map(
        (track): IAutoMovieMotionHumanPreparedTrack =>
          track.type !== "root"
            ? track
            : {
                ...track,
                position: {
                  times: [0, phases.end],
                  width: 3,
                  degree: 1,
                  coefficients: [x, 0, y, RISE, z, 0],
                },
                rotation: {
                  times: [0, phases.end],
                  width: 4,
                  degree: cubic === undefined ? 1 : 3,
                  origins: [0, 0, 0, 1],
                  coefficients: cubic === undefined
                    ? [0, 0, 0, YAW_RATE, 0, 0]
                    : cubic === "yaw"
                      ? [0, 0, 0, 0, 0, -1, 0, -2, 0, 0, 0, 0]
                      : [0, -1, 0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
                },
              },
      );
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: { ...entered, tracks, contacts: [] },
        parts: [],
      });
    },
  });
}

const DURATION: number = 1 / 2;
const RISE: number = 1 / 2;
const YAW_RATE: number = -2;
const TIME_TOLERANCE: number = 1e-7;
const POSE_TOLERANCE: number = 1e-10;
