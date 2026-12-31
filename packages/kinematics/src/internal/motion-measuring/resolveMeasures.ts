import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IMeasureReader } from "./IMeasureReader";
import type { IStatementMeasures } from "./IStatementMeasures";
import { StatementWalk } from "./StatementWalk";
import { walkBounds } from "./walkBounds";
import { walkMeasure } from "./walkMeasure";
import { walkPredicate } from "./walkPredicate";

/**
 * Find every measure of a statement with what it names and what is asked of it.
 *
 * Measures stand in a condition, in the event of an instant, in the aim of a goal, in what
 * an addition follows and in what keeps a lock. Every other statement has none.
 *
 * @param seconds The second of each moment, for bounds that change over time.
 */
export function resolveMeasures(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
): IStatementMeasures {
  const { statement } = resolved;
  const walk: StatementWalk = new StatementWalk(resolved);
  const readers: IMeasureReader[] = [];
  const none = { predicate: null, aim: null };
  switch (statement.type) {
    case "condition": {
      walk.window();
      const predicate = walkPredicate(walk, seconds, statement.that, readers);
      return { readers, predicate, aim: null };
    }
    case "instant": {
      if (statement.at?.type !== "event") return { readers, ...none };
      const predicate = walkPredicate(
        walk,
        seconds,
        statement.at.that,
        readers,
      );
      return { readers, predicate, aim: null };
    }
    case "goal": {
      if (statement.aim.type !== "measure") return { readers, ...none };
      walk.window();
      walkMeasure(walk, statement.aim.measure, readers);
      const bounds = walkBounds(walk, seconds, statement.aim.within);
      return {
        readers,
        predicate: null,
        aim: {
          ...bounds,
          stated: statement.aim.within,
          tolerance: statement.aim.tolerance ?? null,
        },
      };
    }
    case "addition": {
      if (!statement.follows) return { readers, ...none };
      walk.window();
      for (const target of statement.on)
        if (target.type === "coordinate") walk.coordinate();
        else {
          walk.frame();
          walk.frame();
        }
      if (statement.law.type === "lag") walk.coordinate();
      walkMeasure(walk, statement.follows.measure, readers);
      return { readers, ...none };
    }
    case "lock": {
      if (!statement.while) return { readers, ...none };
      walk.window();
      statement.coordinates.forEach(() => {
        walk.coordinate();
      });
      return {
        readers,
        predicate: walkPredicate(walk, seconds, statement.while, readers),
        aim: null,
      };
    }
    case "base":
    case "coupling":
    case "cut":
    case "influence":
    case "keys":
    case "manner":
    case "meeting":
    case "path":
    case "relation":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return { readers, ...none };
  }
}
