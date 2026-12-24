import type { IAutoMovieResolvedPieces, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { layBody } from "./layBody";
import { leastWorkFinding } from "./leastWorkFinding";
import { rootBodies } from "./rootBodies";

/**
 * Lay the bases of every body, with all that is refused of any of them.
 *
 * A body whose root is stated in a frame of another one is laid behind that one. What
 * follows a body that was refused is left out without a finding of its own.
 */
export function layBases({ staging, schedule, carried, tracks = [] }: AutoMovieKinematicsBaseLaying.IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const laid: Map<number, IAutoMovieResolvedPieces> = new Map();
  const errors: (IAutoMovieStagingResult<never> & { success: false })["errors"][number][] = [];
  const left: Map<number, ReadonlySet<number>> = new Map(
    staging.bodies.map((_, body: number): [number, ReadonlySet<number>] => [body, rootBodies(staging, carried, body)]),
  );
  while (left.size > 0) {
    const next = [...left].find(([, waits]): boolean => ![...waits].some((one: number): boolean => left.has(one)));
    if (next === undefined) {
      const names: string = [...left.keys()].map((body: number): string => staging.bodies[body]!.id).join(", ");
      errors.push(leastWorkFinding("AutoMovieKinematicsBaseLaying.lay", {
        kind: "conflict",
        value: names,
        expected: "Roots of which none follows itself",
        reason: `Bases state the roots of these bodies in frames that move with each other or with the body itself: ${names}.`,
        fix: "State one of the roots in the world, or in a frame of a body that follows none of them.",
      }));
      break;
    }
    const [body, waits] = next;
    left.delete(body);
    if ([...waits].some((one: number): boolean => !laid.has(one))) continue;
    const own = layBody(
      { staging, schedule, pieces: [...laid.values()], tracks },
      body,
      carried.find((one: IAutoMovieResolvedPieces): boolean => one.body === body) ?? null,
    );
    if (own.success) laid.set(body, own.value);
    else errors.push(...own.errors);
  }
  return errors.length > 0
    ? { success: false, value: null, errors }
    : { success: true, value: staging.bodies.map((_, body: number): IAutoMovieResolvedPieces => laid.get(body)!) };
}
