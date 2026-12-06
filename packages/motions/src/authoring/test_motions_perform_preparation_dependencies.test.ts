import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResolvedBones,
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

/**
 * A placed action follows the displayed input it actually reads.
 *
 * Scenarios:
 *
 * 1. The observer switches from lead to other at 0.5 s, while the follower
 *    reads the observer and a person with no action stays at its origin.
 * 2. Both orders of sparse and complete bone demand give the same head
 *    position at the same second.
 * 3. Seeking backward, sampling twice and preparing a fresh take give the
 *    same values. The supplied posture callback still runs for a new read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies initial, selective, changed-source, retained-anchor and opaque preparation.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the selective preparation owner on typed in-memory actors and records the prepare callbacks it invokes.
 * @evidence contracts/development/testing.md#independent-expectations Derives each sequence from the fixture's declared reads, transitive reach and original cast order.
 */
export async function test_motions_perform_preparation_dependencies(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const positions: Record<string, number> = {
    lead: 1,
    other: 3,
    observer: 5,
    follower: 7,
    independent: 9,
  };
  const performers: IAutoMovieMotionHumanPerformer[] = Object.entries(positions).map(
    ([subject, x]): IAutoMovieMotionHumanPerformer => ({
      subject,
      body,
      at: { x, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }),
  );
  const head: number = AutoMovieEngineBoneIndex.head;

  function stage(onRead: () => void): AutoMovieMotionHumanPerformance {
    function action(subject: string): AutoMovieMotionHumanChain {
      return AutoMovieMotionHumanChain.subject(subject).play({
        name: "stand",
        params: {},
        template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
          const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "watching", length: 1, fixed: true }],
          });
          const motion: IAutoMovieMotionHumanPrepared =
            AutoMovieMotionHumanAuthoring.prepare(context, {
              phases,
              base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: [],
            });
          if (subject !== "observer" && subject !== "follower") return motion;
          const lead: IAutoMovieMotionHumanPerformerReader = context.performer(
            subject === "observer" ? "lead" : "observer",
          );
          const other: IAutoMovieMotionHumanPerformerReader =
            subject === "observer" ? context.performer("other") : lead;
          function prepareSource(
            source: IAutoMovieMotionHumanPerformerReader,
            sparseFirst: boolean,
          ): (t: number) => number {
            const sparse: (t: number) => IAutoMovieResolvedBones =
              source.prepareBones(["head"]);
            const complete: (t: number) => IAutoMovieResolvedBones =
              source.prepareBones();
            const first = sparseFirst ? sparse : complete;
            const second = sparseFirst ? complete : sparse;
            return (t: number): number => {
              TestValidator.predicate(
                "sparse and complete head demands agree",
                nclose(
                  first(t)[head]!.worldPosition.x,
                  second(t)[head]!.worldPosition.x,
                ),
              );
              return source.root(t).position.x;
            };
          }
          const before: (t: number) => number = prepareSource(lead, true);
          const after: (t: number) => number = prepareSource(other, false);
          const read: IAutoMovieMotionHumanPreparedPosture["read"] =
            (seconds) => {
              if (subject === "observer") onRead();
              const x: number = (seconds < 0.5 ? before : after)(
                context.offset + seconds,
              );
              return {
                ...context.entry.posture,
                root: { ...context.entry.posture.root, x: x + 2 },
              };
            };
          const track: IAutoMovieMotionHumanPreparedPosture = {
            type: "posture", name: "watch", slot: 0, start: 0, end: phases.end,
            over: true, channels: ["root"], driven: ["root"], read,
          };
          return { ...motion, tracks: [...motion.tracks, track] };
        },
      });
    }
    return new AutoMovieMotionHumanPerformance({
      seed: "preparation-dependencies",
      performers,
      composition: AutoMovieEngineComposition.parallel(
        action("lead"),
        action("other"),
        action("observer"),
        action("follower"),
      ),
    });
  }

  let reads: number = 0;
  const first = stage(() => {
    ++reads;
  });
  const fresh = stage(() => {});
  const observer = first.pose("observer");
  const follower = first.pose("follower");
  const independent = first.pose("independent");
  const recomputed = fresh.pose("follower");

  for (const seconds of [0.25, 0.5, 0.83, 1, 0.83, 0.25]) {
    const expected: number = seconds < 0.5 ? 3 : 5;
    const before: number = reads;
    TestValidator.predicate(
      "direct, transitive and untouched roots",
      nclose(observer(seconds).root!.translation.x, expected) &&
        nclose(follower(seconds).root!.translation.x, expected + 2) &&
        nclose(independent(seconds).root!.translation.x, 9) &&
        nclose(recomputed(seconds).root!.translation.x, expected + 2),
    );
    TestValidator.predicate("opaque posture reads stay live", reads > before);
  }
}
