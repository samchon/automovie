import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";

/**
 * List the closed loops of joints that let go while things moved by themselves, with their seconds.
 *
 * The end of a run names the loops that are open, and its events tell when a hold between two links let
 * go. So a loop has the second of the first such event between its two links. A link that moves as one with
 * another can be named by that one, so an event at one of the two counts next. Without any, the
 * loop is open from the end of the run on.
 *
 * @param run What moved, up to `end`.
 * @param begun The states from which it began. What was open there is not told again.
 */
export function loopsOpened(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  run: Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "end" | "events">,
  begun: readonly AutoMoviePhysicsLooseSimulation.IState[],
  end: number,
): readonly AutoMovieKinematicsMotionWriting.IOpened[] {
  const known: Set<string> = new Set(begun.flatMap(keysOf));
  return run.end.flatMap(({ part: { body }, opened = [] }) =>
    opened.flatMap((coupling) => {
      const key: string = `${body}/${coupling}`;
      if (known.has(key)) return [];
      known.add(key);
      return [{ body, coupling, second: secondOf(body, coupling) }];
    }),
  );

  function secondOf(body: number, coupling: number): number {
    const loop: IAutoMovieResolvedRig["couplings"][number] | undefined =
      bodies[body]!.rig.couplings[coupling];
    const links: readonly number[] = loop?.type === "loop"
      ? [loop.a.link, loop.b.link]
      : [];
    const partings = run.events
      .filter(
        ({ kind, statement, a, b }) =>
          kind === "parted" && statement === -1 && a.body === body && b?.body === body,
      )
      .map(({ second, a, b }) => ({
        second,
        met: links.filter((link) => a.link === link || b!.link === link).length,
      }));
    for (const met of [2, 1]) {
      const seconds: readonly number[] = partings
        .filter((one) => one.met === met)
        .map(({ second }) => second);
      if (seconds.length > 0) return Math.min(...seconds);
    }
    return end;
  }
}

function keysOf(
  { part: { body }, opened = [] }: AutoMoviePhysicsLooseSimulation.IState,
): readonly string[] {
  return opened.map((coupling) => `${body}/${coupling}`);
}
