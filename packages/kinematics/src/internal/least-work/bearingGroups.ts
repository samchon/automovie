import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IBearingGroup } from "./IBearingGroup";
import { frameUnknowns } from "./frameUnknowns";
import { movingBodies } from "./movingBodies";

/**
 * Tell which bodies are borne together in one phase.
 *
 * A body that can shift its mass by its joints is asked for its own balance, with all that
 * it carries. A thing without joints goes with whoever carries it, and is asked alone when
 * only what stands fixed does. A body that carries others is asked with them, and each of
 * them that has joints is asked again for itself.
 *
 * What a joint moves carries as a free body does, also where the root of its body is fixed.
 * Nothing then has to balance, because the fixed root bears whatever its links carry.
 *
 * @param held Who gives each body its place in this phase.
 */
export function bearingGroups(
  staging: IAutoMovieResolvedStaging,
  held: readonly AutoMovieKinematicsHolderReading.IHeld[],
): readonly IBearingGroup[] {
  const { bodies, statements }: IAutoMovieResolvedStaging = staging;
  /** Whether a link behind a joint of a fixed body bears the body in one of these relations. */
  function isLifted(relations: Int32Array): boolean {
    return relations.some((relation: number): boolean =>
      statements[relation]!.frames.slice(0, 2).some((
        frame: IAutoMovieResolvedFrame,
      ): boolean => {
        const moving: readonly number[] = movingBodies(frame);
        return frameUnknowns(staging, frame).some((
          { body, coordinates }: IAutoMovieResolvedPart.IUnknown,
        ): boolean =>
          bodies[body]!.fixed && coordinates.length > 0 && moving.includes(body));
      }));
  }
  const lifted: ReadonlySet<number> = new Set(
    held.filter(({ relations }): boolean => isLifted(relations)).map(
      ({ body }): number => body,
    ),
  );
  const bearers: ReadonlyMap<number, readonly number[]> = new Map(
    held.filter(({ body }): boolean => !bodies[body]!.fixed).map((
      { body, relations },
    ): [number, readonly number[]] => [
      body,
      Array.from(relations)
        .flatMap((relation: number): readonly number[] => statements[relation]!.frames.slice(0, 2).flatMap(movingBodies))
        .filter((other: number): boolean => other !== body && !bodies[other]!.fixed),
    ]),
  );
  const carried: Map<number, number[]> = new Map(
    [...bearers.keys()].map((body: number): [number, number[]] => [body, []]),
  );
  for (const [body, own] of bearers)
    for (const bearer of own) carried.get(bearer)?.push(body);
  const groups: Map<string, IBearingGroup> = new Map();
  for (const [first, others] of bearers) {
    // A channel may change a payload's weight but gives it no joint to balance with.
    if (
      (others.length > 0 ||
      lifted.has(first)) &&
      !bodies[first]!.rig.links.some((
      { count }: IAutoMovieResolvedLink,
    ): boolean => count > 0)
    )
      continue;
    // A set is read on while it grows, so what a carried body carries is reached too.
    const group: Set<number> = new Set([first]);
    for (const bearer of group)
      for (const body of carried.get(bearer)!) group.add(body);
    const rising: Int32Array = Int32Array.from(group).sort(
      (a: number, b: number): number => a - b,
    );
    const key: string = rising.join();
    if (!groups.has(key)) groups.set(key, { first, bodies: rising });
  }
  return [...groups.values()];
}
