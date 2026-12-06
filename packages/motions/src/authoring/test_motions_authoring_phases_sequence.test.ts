import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { resolve as humanSkillResolve } from "../internal/striking-timing/human-skill/resolve";

/** The walk to a ladder's base and the steady hold on it, seconds. */
const WALK: number = 1.2;
const STEADY: number = 2;

/** The grip's reach and target width, metres. */
const GRIP: IAutoMovieMotionHumanPhasesAimed = {
  type: "aimed",
  reach: 0.4,
  target: 0.03,
};

/** The release's free-space travel, metres. */
const RELEASE: IAutoMovieMotionHumanPhasesTransport = {
  type: "transport",
  reach: 0.4,
};

/** The phase names in order, with `start` and `end`. */
const INSTANTS = ["start", "walk", "grip", "steady", "release", "end"] as const;

/**
 * Named phases lay out an action whose shape is not a single reach on one
 * clock: each name opens its phase, a still or fixed phase keeps its length
 * under the manner, a timed moving phase takes the performer's own time under
 * the neutral manner, a silent phase is an instant but no event, and an added
 * name is one more name for its instant.
 *
 * Scenarios, steadying a ladder (walk 1.2 s, an aimed grip, a 2 s steady hold,
 * a transported release):
 *
 * 1. With every phase still, the instants are the running sum of the lengths:
 *    `start` and `walk` at 0, `grip` at 1.2, `steady` at 1.2 plus the grip's
 *    aimed time, `release` 2 s later and `end` after the release's transport
 *    time.
 * 2. With the grip and the release moving and the walk fixed, at a novice's and an
 *    elite's skill alike, the instants lie in order, the walk and the steady
 *    hold keep their 1.2 s and 2 s, and the grip and the release take the
 *    performer's own aimed and free-space times.
 * 3. Progress between two named instants is minimum-jerk: 0 at the opening, 1 at
 *    the close and one half at the midpoint.
 * 4. With the walk silent and `steady` also named `braced`, the events are `grip`,
 *    `steady`, `braced` and `release` at their instants' shares, with no `walk`
 *    at 0; `braced` reads as `steady` everywhere.
 * 5. The same context lays out the same instants twice.
 * 6. Under a manner of pace 2 (no variation, no Flow), the moving grip and release
 *    take half their neutral seconds, the still steady hold too (its hold
 *    factor is the tempo when Flow is 0), while the fixed walk keeps 1.2 s; a
 *    phase given as a skill range halves as well.
 * 7. A zero-length touch and its release keep distinct events at second 1 of a
 *    four-second action. The touch is complete at that exact second.
 * 8. A phase set by action tempo keeps its measured seconds under a separate
 *    manner, while a neighboring ordinary phase also takes the manner's pace.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the running sum, the still, fixed and timed phases, the progress, the events and names, and the repeat.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the phases from a performer's context and reads their instants, progress and events.
 * @evidence contracts/development/testing.md#independent-expectations The running sums are added by hand from the lengths and the performer's own aimed and free-space times (`AutoMovieMotionHumanVariation`); minimum-jerk progress is one half at a window's midpoint by its symmetry.
 */
export async function test_motions_authoring_phases_sequence(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  // The trained performer's own times for the grip and the release.
  const trained = {
    ...motionActionContext(body, {}),
    skill: humanSkillResolve({ type: "level", level: "trained" }, "unit"),
  };
  const grip: number = AutoMovieMotionHumanVariation.accuracy(trained, {
    distance: GRIP.reach,
    target: GRIP.target,
  }).duration;
  const release: number = AutoMovieMotionHumanVariation.transport(trained, {
    distance: RELEASE.reach,
    target: 0,
  }).duration;
  const lay = (
    level: "novice" | "trained" | "elite",
    still: boolean,
  ): IAutoMovieMotionHumanPhases<(typeof INSTANTS)[number] | "braced"> =>
    AutoMovieMotionHumanPhases.sequence(
      {
        ...motionActionContext(body, {}),
        skill: humanSkillResolve({ type: "level", level }, "unit"),
      },
      {
        phases: [
          { name: "walk", length: WALK, still, fixed: true, event: false },
          { name: "grip", length: GRIP, still },
          { name: "steady", length: STEADY, still: true },
          { name: "release", length: RELEASE, still },
        ],
        names: { steady: "braced" },
      },
    );

  const held = lay("trained", true);
  const sums: readonly number[] = [
    0,
    0,
    WALK,
    WALK + grip,
    WALK + grip + STEADY,
    WALK + grip + STEADY + release,
  ];
  TestValidator.predicate(
    "still phases: the instants are the running sum of the lengths",
    INSTANTS.every((name, i: number): boolean =>
      nclose(held.time(name), sums[i]!),
    ) && nclose(held.end, sums.at(-1)!),
  );

  for (const level of ["novice", "elite"] as const) {
    const phases = lay(level, false);
    const own = {
      ...motionActionContext(body, {}),
      skill: humanSkillResolve({ type: "level", level }, "unit"),
    };
    const ownGrip: number = AutoMovieMotionHumanVariation.accuracy(own, {
      distance: GRIP.reach,
      target: GRIP.target,
    }).duration;
    const ownRelease: number = AutoMovieMotionHumanVariation.transport(own, {
      distance: RELEASE.reach,
      target: 0,
    }).duration;
    const at = phases.time;
    TestValidator.predicate(
      `${level}: the instants lie in order`,
      at("start") === 0 &&
        at("walk") === 0 &&
        at("walk") < at("grip") &&
        at("grip") < at("steady") &&
        at("steady") < at("release") &&
        at("release") < at("end") &&
        nclose(at("end"), phases.end),
    );
    TestValidator.predicate(
      `${level}: the fixed walk and the steady hold keep their lengths, the timed phases their own times`,
      nclose(at("grip") - at("walk"), WALK) &&
        nclose(at("release") - at("steady"), STEADY) &&
        nclose(at("steady") - at("grip"), ownGrip) &&
        nclose(at("end") - at("release"), ownRelease),
    );
    const ratio = phases.ratio("grip", "steady");
    const middle: number = (at("grip") + at("steady")) / 2;
    TestValidator.predicate(
      `${level}: progress is minimum-jerk between two named instants`,
      ratio(at("grip")) === 0 &&
        ratio(at("steady")) === 1 &&
        nclose(ratio(middle), 0.5),
    );
    const events = phases.events();
    TestValidator.equals(
      `${level}: the events are the named phases and the added name, the silent walk left out`,
      events
        .map((event) => event.name)
        .sort((a: string, b: string): number => a.localeCompare(b)),
      ["braced", "grip", "release", "steady"],
    );
    TestValidator.predicate(
      `${level}: each event lies at its instant's second; the added name reads as its instant`,
      events.every((event): boolean =>
        nclose(event.time, at(event.name as never)),
      ) &&
        at("braced") === at("steady") &&
        phases.ratio("grip", "braced")(middle) ===
          ratio(middle),
    );
    const again = lay(level, false);
    TestValidator.equals(
      `${level}: the same context lays out the same instants`,
      INSTANTS.map(again.time),
      INSTANTS.map(at),
    );
  }

  // A pace of 2 halves every moving phase and, with no Flow, every hold; a
  // fixed phase keeps its seconds.
  const paced = (pace: number) =>
    AutoMovieMotionHumanPhases.sequence(trained, {
      phases: [
        { name: "walk", length: WALK, fixed: true, event: false },
        { name: "grip", length: GRIP },
        { name: "steady", length: STEADY, still: true },
        { name: "release", length: RELEASE },
      ],
      manner: { pace },
    });
  const neutral = paced(1);
  const fast = paced(2);
  const span = (
    phases: typeof neutral,
    from: "walk" | "grip" | "steady" | "release",
    to: "grip" | "steady" | "release" | "end",
  ): number => phases.time(to) - phases.time(from);
  TestValidator.predicate(
    "a pace of 2 halves the moving phases and the hold and keeps the fixed one",
    nclose(
      span(fast, "grip", "steady"),
      span(neutral, "grip", "steady") / 2,
      1e-12,
    ) &&
      nclose(
        span(fast, "release", "end"),
        span(neutral, "release", "end") / 2,
        1e-12,
      ) &&
      nclose(span(fast, "walk", "grip"), WALK, 1e-12) &&
      nclose(span(fast, "steady", "release"), STEADY / 2, 1e-12),
  );

  // A ranged phase is the performer's own time, which the pace scales too.
  const ranged = (pace: number): number =>
    AutoMovieMotionHumanPhases.sequence(trained, {
      phases: [
        {
          name: "sweep",
          length: {
            type: "range",
            range: {
              key: "test.sweep",
              novice: 1.2,
              elite: 0.8,
              unit: "s",
              source: { type: "cited", citation: "a test range" },
            },
          },
        },
      ],
      manner: { pace },
    }).end;
  TestValidator.predicate(
    "a pace of 2 halves a ranged phase",
    nclose(ranged(2), ranged(1) / 2, 1e-12),
  );

  const synchronized = AutoMovieMotionHumanPhases.sequence(
    { ...trained, tempo: 1.5 },
    {
      manner: { pace: 2 },
      phases: [
        { name: "carry", length: { type: "action-tempo", seconds: 0.8 } },
        { name: "release", length: 0.8 },
      ],
    },
  );
  TestValidator.predicate(
    "the synchronized phase applies action tempo alone",
    nclose(synchronized.time("release"), 1.2, 1e-12) &&
      nclose(synchronized.end, 1.8, 1e-12),
  );

  const touch = AutoMovieMotionHumanPhases.sequence(trained, {
    phases: [
      { name: "reach", length: 1, fixed: true, event: false },
      { name: "touch", length: 0, fixed: true },
      { name: "release", length: 3, fixed: true },
    ],
  });
  TestValidator.equals(
    "coincident events keep their authored order",
    touch.events(),
    [
      { name: "touch", time: 1 },
      { name: "release", time: 1 },
    ],
  );
  const ratio = touch.ratio("touch", "release");
  TestValidator.predicate(
    "the touch is complete at its exact and repeated second",
    ratio(1.25) === 1 &&
      ratio(1) === 1 &&
      ratio(0.75) === 0 &&
      ratio(1) === 1,
  );
}
