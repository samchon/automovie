import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieEngineKeyframeSearch.prepareFirstAfter` passes over equal keys, and
 * `prepareFirstContaining` reads the earliest-listed half-open interval holding a time.
 *
 * Scenarios:
 *
 * 1. On keys 0, 1, 1, 2 the first key after 1 is index 3, the first at or
 *    after 1 is index 1, and the first after 2 is the key count.
 * 2. Phases 0-1, 1-2 and 2-3 that touch read the later phase at its
 *    start, and none before 0 or at or after 3.
 * 3. Overlapping intervals 0-10 listed after 2-4 and 4-6 read 2-4 at 3 and
 *    4-6 at 4 and 5, and 0-10 at 1 and 7; an inverted interval holds nothing.
 * 4. A lone interval includes its start and excludes its end, and
 *    no intervals read nothing.
 */
export function test_engine_math_keyframe_search_intervals(): void {
  // 1.
  const keys: number[] = [0, 1, 1, 2];
  function at(index: number): number {
    return keys[index]!;
  }
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(keys.length, at);
  const atOrAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(keys.length, at);
  TestValidator.equals(
    "the first key after a repeated time passes every equal key",
    [after(1), atOrAfter(1), after(2)],
    [3, 1, 4],
  );

  // 2.
  interface IPhase extends AutoMovieEngineKeyframeSearch.IInterval {
    name: string;
  }
  const phases: IPhase[] = [
    { name: "a", start: 0, end: 1 },
    { name: "b", start: 1, end: 2 },
    { name: "c", start: 2, end: 3 },
  ];
  const phase: (time: number) => IPhase | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(phases);
  TestValidator.equals(
    "touching phases give a shared boundary to the later one",
    [-0.5, 0, 0.5, 1, 1.5, 2, 3, 3.5].map(
      (t: number): string | undefined => phase(t)?.name,
    ),
    [undefined, "a", "a", "b", "b", "c", undefined, undefined],
  );

  // 3.
  const layered: IPhase[] = [
    { name: "first", start: 2, end: 4 },
    { name: "second", start: 4, end: 6 },
    { name: "inverted", start: 8, end: 7 },
    { name: "base", start: 0, end: 10 },
  ];
  const layer: (time: number) => IPhase | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(layered);
  TestValidator.equals(
    "overlapping intervals read the earliest listed",
    [1, 3, 4, 5, 7, 7.5, 10, 10.5].map(
      (t: number): string | undefined => layer(t)?.name,
    ),
    ["base", "first", "second", "second", "base", "base", undefined, undefined],
  );

  // 4.
  type Reader = (
    time: number,
  ) => AutoMovieEngineKeyframeSearch.IInterval | undefined;
  const lone: Reader = AutoMovieEngineKeyframeSearch.prepareFirstContaining([
    { start: 1, end: 2 },
  ]);
  const none: Reader = AutoMovieEngineKeyframeSearch.prepareFirstContaining([]);
  TestValidator.equals(
    "a lone interval includes its start and excludes its end",
    [lone(1) !== undefined, lone(2) !== undefined, lone(2.5), none(1)],
    [true, false, undefined, undefined],
  );
}
