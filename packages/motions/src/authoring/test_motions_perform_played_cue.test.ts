import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Placed motions expose only the events in their realized spans.
 *
 * A phased entry starts after a planned reach. It can finish before contact,
 * cut exactly at contact, or play both contacts. The layer clock follows the
 * played contact and can also use an independently authored cue track.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the phased entry, early and exact cuts, repeated contacts and the unaffected film-time track.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the motion instant and layer resolvers with a placed typed segment over a stored body. A read returns film seconds or the refusal's event axis.
 * @evidence contracts/development/testing.md#independent-expectations A plan with time zero 2 and duration 4 puts shares 0.125, 0.5 and 0.75 at 2.5, 4 and 5 seconds. The fixture admits time from 3 through the specified cut, establishing the expected events without reading the resolver.
 */
export async function test_motions_perform_played_cue(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const authored = { of: "tape", event: "contact" };
  const played = { of: "seat", event: "contact" };
  function motion(
    context: IAutoMovieMotionHumanActionContext<{ length: number }>,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "hold",
          length: context.params.length,
          fixed: true,
          event: false,
        },
      ],
    });
    const base = AutoMovieMotionHumanBase.entered(context, { phases });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base:
        context.params.length === 4
          ? {
              ...base,
              events: [
                { name: "reach", time: 0.5 },
                { name: "contact", time: 2 },
                { name: "contact", time: 3 },
              ],
            }
          : base,
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "seat", window: "anytime", entry: 0.25, blend: 0 }],
      }),
      parts: [],
    });
  }
  function stage(
    cut: number,
    start = authored,
    track: readonly IAutoMovieScheduleCue[] = [{ name: "contact", time: 4 }],
  ): AutoMovieMotionHumanPerformance {
    const actor = AutoMovieMotionHumanChain.subject("actor")
      .play({ name: "lead", template: motion, params: { length: 5 } })
      .until({ type: "share", ratio: 0.6 })
      .play({
        name: "seat",
        anchor: "seat",
        template: motion,
        params: { length: 4 },
      });
    return new AutoMovieMotionHumanPerformance({
      seed: "played-cue",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: (cut === 1
        ? actor
        : actor.until({ type: "share", ratio: cut })
      ).node,
      cues: { tape: track },
      layers: {
        actor: [
          {
            layer: AutoMovieMotionHumanSecondary.affect([]),
            start,
            end: 6,
            anchor: "response",
          },
        ],
      },
    });
  }
  const full = stage(1, played);
  const exact = stage(1 / 3, played);
  const early = stage(0.25);
  TestValidator.equals(
    "contacts remain on their film clock through reverse reads",
    [full.time({ ...played, index: 1 }), full.time(played)],
    [5, 4],
  );
  TestValidator.error("the reach precedes the phased entry", () =>
    full.time({ of: "seat", event: "reach" }),
  );
  TestValidator.equals(
    "an exact cut retains the contact and its layer onset",
    [exact.time(played), exact.time({ of: "response", event: "onset" })],
    [4, 4],
  );
  TestValidator.error("the second contact is cut", () =>
    exact.time({ ...played, index: 1 }),
  );
  function abandoned(read: () => unknown): boolean {
    try {
      read();
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "event" &&
        error.feasible?.kind === "alternatives" &&
        !error.feasible.values.includes("contact")
      );
    }
    return false;
  }
  TestValidator.predicate(
    "an early cut abandons contact for readers and layers",
    abandoned(() => early.time(played)) && abandoned(() => stage(0.25, played)),
  );
  const replacement = stage(0.25, authored, [
    { name: "contact", time: 4.25 },
    { name: "contact", time: 5 },
  ]);
  const second = { ...authored, index: 1, offset: -0.25 };
  TestValidator.equals(
    "authored cues keep their own indexes across takes and seeks",
    [
      replacement.time(second),
      early.time({ ...authored, offset: 0.125 }),
      replacement.time({ ...authored, offset: 0.25 }),
      full.time({ ...played, index: 1 }),
      replacement.time(second),
      early.time({ of: "response", event: "onset" }),
    ],
    [4.75, 4.125, 4.5, 5, 4.75, 4],
  );
}
