import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { AutoMovieMotionHumanWorkout } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin each solo figure's departures, footfalls and settling cut.
 *
 * Scenarios:
 * 1. Step-touch reverses direction after two beats and the other foot leads.
 * 2. A left-leading box alternates feet through six beats of an uneven score,
 *    including the second departure at 0.875 s.
 * 3. Both figures land on every score cue without moving the exit before the
 *    final landing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name both figures, the timing sources and the contact and cut behavior.
 * @evidence contracts/development/testing.md#behavioral-verification The public dance template prepares each figure from one standing body and its beat inputs. The plan exposes contact windows, event times and the cut.
 * @evidence contracts/development/testing.md#independent-expectations Each row states its expected beat clock and foot order. The preceding half-beat determines departure independently of the plan.
 */
export async function test_motions_exercise_beat_footwork_plan_figures(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const irregular: readonly number[] = [0.5, 1.25, 1.75, 2.25, 2.75, 3.5];
  const cases: readonly IFigure[] = [
    {
      params: { kind: "stepTouch", count: 4 },
      beats: [0.5, 1, 1.5, 2],
      feet: ["right", "left", "left", "right"],
      end: 2.5,
    },
    {
      params: {
        kind: "boxStep",
        count: 6,
        side: "left",
        lock: { of: "score", mode: "exact" },
      },
      beats: irregular,
      feet: ["left", "right", "left", "right", "left", "right"],
      end: 4.25,
    },
  ];
  for (const { params, beats, feet, end } of cases) {
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.dance(
      {
        ...motionActionContext(body, params, { offset: 10, tempo: 2 }),
        cue: (): readonly IAutoMovieScheduleCue[] =>
          irregular.map(
            (time: number): IAutoMovieScheduleCue => ({
              name: "beat",
              time: 10 + time,
            }),
          ),
      },
    );
    TestValidator.equals(
      `${params.kind} decisive event`,
      plan.decisive,
      "beat1",
    );
    TestValidator.equals(
      `${params.kind} cut starts at relax`,
      plan.interrupts.stand?.[0]?.window.start,
      "relax",
    );
    TestValidator.predicate(
      `${params.kind} settles for the last interval`,
      nclose(plan.end, end, EPSILON),
    );
    for (const [index, seconds] of beats.entries()) {
      const departure: number = ((beats[index - 1] ?? 0) + seconds) / 2;
      const foot: IAutoMovieMotionHumanPreparedContact["part"] = `${feet[index]!}Foot`;
      TestValidator.predicate(
        `${params.kind} foot ${index + 1} leaves on the preceding half-beat`,
        plan.contacts.some(({ part, end: until, kind }) =>
          part === foot && kind === "plant" && nclose(until * end, departure, EPSILON),
        ),
      );
      const names: readonly string[] = [
        `beat${index + 1}`,
        `footfall${index + 1}`,
      ];
      TestValidator.predicate(
        `${params.kind} landing ${index + 1} has its beat, footfall and bearing window`,
        names.every((name: string): boolean =>
          nclose(plan.events.find((event) => event.name === name)?.time ?? -1, seconds, EPSILON),
        ) && plan.contacts.some(({ part, start, kind }) =>
          part === foot && kind === "plant" && nclose(start * end, seconds, EPSILON),
        ),
      );
    }
  }
}

/** A figure's clock and which foot bears on each landing. */
interface IFigure {
  params: AutoMovieMotionHumanWorkout.IDance;
  beats: readonly number[];
  feet: readonly AutoMovieHumanSide[];
  end: number;
}

const EPSILON: number = 1e-12;
