import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IKeyedCurves } from "./IKeyedCurves";
import { layBody } from "./layBody";
import { rootBodies } from "./rootBodies";

/**
 * Lay the bases of every body, and tell what they miss.
 *
 * A body whose root is stated in a frame of another one is laid behind that one. Where roots
 * follow each other in a circle, the last body of it is laid first, without that frame.
 */
export function layBases(
  { staging, schedule, carried, tracks = [] }: AutoMovieKinematicsBaseLaying.IProps,
  curves?: IKeyedCurves,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const findings: StagedFinding[] = [];
  const bases: number[][] = staging.bodies.map((): number[] => []);
  for (const [number, { statement, bodies }] of staging.statements.entries())
    if (statement.type === "base") bases[bodies[0]!]!.push(number);
  const ways: IAutoMovieResolvedPieces[][] = staging.bodies.map(
    (): IAutoMovieResolvedPieces[] => [],
  );
  for (const way of carried) ways[way.body]!.push(way);

  // Every body reads what was laid before it, so the list grows while they go on.
  const pieces: IAutoMovieResolvedPieces[] = [];
  const left: Map<number, ReadonlySet<number>> = new Map(
    staging.bodies.map((_, body: number): [number, ReadonlySet<number>] => [
      body,
      rootBodies(staging, bases[body]!, ways, body),
    ]),
  );
  while (left.size > 0) {
    let body: number | undefined = firstReady(left);
    if (body === undefined) {
      const names: string = [...left.keys()].map((one: number): string => staging.bodies[one]!.id).join(
        ", ",
      );
      findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
        kind: "conflict",
        value: names,
        expected: "Roots of which none follows itself",
        reason: `Bases state the roots of these bodies in frames that move with each other or with the body itself: ${names}.`,
        fix: "State one of the roots in the world, or in a frame of a body that follows none of them.",
      }));
      body = [...left.keys()].at(-1)!;
    }
    left.delete(body);
    pieces.push(
      layBody(
        { staging, schedule, pieces, tracks },
        body,
        bases[body]!,
        ways[body]![0] ?? null,
        findings,
        curves,
      ),
    );
  }
  return answerWith(
    pieces.sort((a, b): number => a.body - b.body),
    findings,
  );
}

/** Find the first body that waits for none of those that are left. */
function firstReady(
  left: ReadonlyMap<number, ReadonlySet<number>>,
): number | undefined {
  search: for (const [body, waits] of left) {
    for (const one of waits) if (left.has(one)) continue search;
    return body;
  }
  return undefined;
}
