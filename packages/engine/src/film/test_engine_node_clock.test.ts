import {
  AutoMovieEngineEditorial,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  IAutoMovieCut,
  IAutoMoviePlaybackSample,
  IAutoMoviePlaybackTimeline,
  IAutoMovieShot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Resolve a continuous performance through the public Engine entry point.
 * The engine-node compiler profile runs this same entry without DOM libraries.
 *
 * Scenarios:
 * 1. Admit a two-second continuous performance at four frames per second.
 * 2. Resolve its first, interior and final encoded instants in reverse order.
 * 3. Repeated samples own their records and preserve the authored local clock.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls public cutSequence, sequenceTimeline and resolveFromTimeline, checking admitted runtime, shot identity, local time, absent blend and independently owned samples. The engine-node profile also compiles this real public consumer without browser declarations.
 * @evidence contracts/development/testing.md#independent-expectations The authored two-second shot at four fps has encoded instants i/4 for i from zero through seven, and an untrimmed continuous shot keeps output time as its local time. Hand-authored instants 0, 0.75 and 1.75 supply the oracle without deriving it from the resolver.
 * @evidence contracts/development/common.md#meaningful-documentation A finite two-second performance at four frames per second exercises first, interior and final times in reverse order. Repeated reads keep distinct records and the authored clock.
 */
export function test_engine_node_clock(): void {
  const shot: IAutoMovieShot = {
    id: "continuous-performance",
    name: null,
    scene: "stage",
    camera: "audience",
    cameraMotion: null,
    performances: [],
    objectMotions: [],
    duration: 2,
  };
  const cut: IAutoMovieCut = AutoMovieEngineEditorial.cutSequence(
    {
      sequence: { id: "continuous-cut", name: "Continuous performance" },
      fps: 4,
      entries: [{ shot: shot.id, trim: null, transition: null }],
      pacing: "One continuous performance.",
      continuity: "No restart across sampled instants.",
    },
    [shot],
  );
  TestValidator.equals("continuous cut admitted", cut.success, true);
  if (!cut.success) throw new Error("Continuous cut was refused.");

  const timeline: IAutoMoviePlaybackTimeline = AutoMovieEngineEditorial.sequenceTimeline(
    cut.sequence,
    [shot],
  );
  TestValidator.predicate("two-second runtime", nclose(timeline.runtime, 2));
  for (const seconds of [1.75, 0.75, 0]) {
    const sample: IAutoMoviePlaybackSample = AutoMovieEnginePlayback.resolveFromTimeline(
      cut.sequence,
      timeline,
      seconds,
    );
    TestValidator.equals("continuous shot", sample.shot, shot.id);
    TestValidator.predicate(
      "untrimmed local clock",
      nclose(sample.time, seconds),
    );
    TestValidator.equals("no transition", sample.blend, null);
  }

  const first: IAutoMoviePlaybackSample = AutoMovieEnginePlayback.resolveFromTimeline(
    cut.sequence,
    timeline,
    0.75,
  );
  first.time = 99;
  const repeated: IAutoMoviePlaybackSample = AutoMovieEnginePlayback.resolveFromTimeline(
    cut.sequence,
    timeline,
    0.75,
  );
  TestValidator.predicate("independent sample record", first !== repeated);
  TestValidator.predicate("repeated local clock", nclose(repeated.time, 0.75));
}
