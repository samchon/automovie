import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IStatementDemand } from "./IStatementDemand";
import { asksForForces } from "./asksForForces";
import { frameUnknowns } from "./frameUnknowns";
import { movingBodies } from "./movingBodies";
import { pushedBodies } from "./pushedBodies";
import { wholeBody } from "./wholeBody";

/**
 * Tell what a statement can change and what it reads for it.
 *
 * A wish changes what it lets move. A base, a lock and an addition change what they name,
 * and not the frame in which they are stated. What pushes, replaces or forms a body can
 * change all of it. An instant that waits for something reads that from the begin on.
 *
 * A clearance can divert either participant. Only an unrestricted passage with
 * no resistance can leave the other side unread.
 */
export function statementDemand(
  staging: IAutoMovieResolvedStaging,
  one: IAutoMovieResolvedStatement,
  { may, unknowns, values, statements, loose }: IAutoMovieResolvedReads.IStatement,
): IStatementDemand {
  const { statement, frames, bodies, sets, coordinates, from, to } = one;
  const whole = (body: number): IUnknown => wholeBody(staging, body);
  const uses = (
    some: readonly IAutoMovieResolvedCoordinateUse[],
  ): readonly IUnknown[] =>
    some.map(
      (use): IUnknown => ({
        body: use.body,
        root: false,
        coordinates: use.coordinates,
      }),
    );
  const inSets: readonly IUnknown[] = sets.flatMap(({ parts }) =>
    parts.map(({ body }): IUnknown => whole(body)),
  );
  const inFrames: readonly IUnknown[] = frames.flatMap((frame) =>
    frameUnknowns(staging, frame),
  );
  const demand = (
    writes: readonly IUnknown[],
    reads: readonly IUnknown[] = unknowns,
  ): IStatementDemand => ({
    writes,
    reads,
    span: from < 0 ? null : { from, to },
    kept: values.map(({ moment, of }): IStatementDemand.IKept => ({
      moment, reads: of.type === "frame" ? frameUnknowns(staging, frames[of.frame]!) : inFrames,
    })),
    statements: Array.from(statements),
    loose: Array.from(loose),
    weighed: asksForForces(one) === false ? [] : [...new Set([
      ...bodies, ...coordinates.map(({ body }): number => body), ...frames.flatMap(movingBodies),
      ...Array.from(one.statements).flatMap((
        other: number,
      ): readonly number[] => staging.statements[other]!.frames.flatMap(movingBodies)),
    ])],
  });

  switch (statement.type) {
    case "relation":
    case "coupling":
    case "goal":
    case "path":
    case "keys":
      return demand(may);
    case "base":
      return demand(unknowns.filter(({ body }): boolean => body === bodies[0]));
    case "lock":
      return demand(uses(coordinates.slice(0, statement.coordinates.length)));
    case "addition": {
      const own: readonly IUnknown[] = uses(
        coordinates.slice(
          0,
          statement.on.filter(({ type }): boolean => type === "coordinate").length,
        ),
      );
      // Each target that is a frame names itself and then the frame in which it is moved.
      const moved: readonly IUnknown[] = statement.on
        .filter(({ type }): boolean => type === "frame")
        .flatMap((_, index: number) => frameUnknowns(staging, frames[2 * index]!));
      return demand([...own, ...moved]);
    }
    case "influence":
      return demand(pushedBodies(one).map(whole), inFrames);
    case "replace":
    case "cut":
    case "shape":
      return {
        ...demand(Array.from(bodies, whole), [...inFrames, ...Array.from(bodies, whole)]),
        loose: statement.type === "replace" ? [] : Array.from(bodies),
      };
    case "manner":
    case "release":
      return demand(Array.from(bodies, whole), []);
    case "meeting":
      return statement.law.type === "pass" && !statement.law.resists
        ? demand([], [])
        : demand(inSets, inSets);
    case "instant":
      if (statement.at?.type !== "event") return demand([], []);
      return {
        ...demand([], [...inFrames, ...inSets, ...uses(coordinates), ...Array.from(bodies, whole)]),
        span: { from: 0, to },
        statements: Array.from(one.statements),
      };
    case "condition":
    case "set":
      return demand([]);
  }
}

type IUnknown = IAutoMovieResolvedPart.IUnknown;
