import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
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
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const laid: Map<number, IAutoMovieResolvedPieces> = new Map();
  const findings: StagedFinding[] = [];
  const left: Map<number, ReadonlySet<number>> = new Map(
    staging.bodies.map((_, body: number): [number, ReadonlySet<number>] => [
      body,
      rootBodies(staging, carried, body),
    ]),
  );
  while (left.size > 0) {
    let next = [...left].find(
      ([, waits]): boolean => ![...waits].some((one: number): boolean => left.has(one)),
    );
    if (next === undefined) {
      const names: string = [...left.keys()].map((body: number): string => staging.bodies[body]!.id).join(
        ", ",
      );
      findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
        kind: "conflict",
        value: names,
        expected: "Roots of which none follows itself",
        reason: `Bases state the roots of these bodies in frames that move with each other or with the body itself: ${names}.`,
        fix: "State one of the roots in the world, or in a frame of a body that follows none of them.",
      }));
      next = [...left].at(-1)!;
    }
    const [body] = next;
    left.delete(body);
    laid.set(body, layBody(
      { staging, schedule, pieces: [...laid.values()], tracks },
      body,
      carried.find((one: IAutoMovieResolvedPieces): boolean => one.body === body) ?? null,
      findings,
    ));
  }
  return answerWith(
    staging.bodies.map(
      (_, body: number): IAutoMovieResolvedPieces => laid.get(body)!,
    ),
    findings,
  );
}
