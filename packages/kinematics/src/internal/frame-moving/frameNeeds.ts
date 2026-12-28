import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { linksRead } from "../frame-owners/linksRead";
import { carriedThrough } from "../frame-reading/carriedThrough";

/** Resolve only the mass groups active at this reading, including their carried bodies. */
export function frameNeeds(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly frames: readonly IAutoMovieResolvedFrame[];
  readonly relations: Iterable<number>;
}) {
  const roots = new Set<number>();
  function visit(frame: IAutoMovieResolvedFrame): void {
    if (frame.type !== "derived") return;
    if (frame.rule.type === "mass")
      for (const body of frame.bodies) roots.add(body);
    frame.of.forEach(visit);
  }
  props.frames.forEach(visit);
  const relations: AutoMovieKinematicsFrameReading.IRelation[] = [];
  const named: Set<number> = new Set(props.frames.flatMap(bodiesOfFrame));
  if (roots.size) {
    const stands = (frame: IAutoMovieResolvedFrame): boolean =>
      frame.type === "derived"
        ? frame.of.length > 0 && frame.of.every(stands)
        : frame.body < 0 || props.staging.bodies[frame.body]!.fixed;
    for (const number of props.relations) {
      const resolved: IAutoMovieResolvedStatement = props.staging.statements[number]!;
      const [a, b] = resolved.frames;
      if (
        resolved.statement.type !== "relation" ||
        a === undefined ||
        b === undefined
      )
        continue;
      const { lead } = resolved.statement;
      relations.push({
        a,
        b,
        lead: typeof lead === "number"
          ? lead
          : lead !== undefined
            ? 0.5
            : stands(a)
              ? 1
              : stands(b)
                ? 0
                : 0.5,
      });
    }
  }
  const masses = roots.size ? carriedThrough(relations, roots) : roots;
  for (const body of masses) named.add(body);
  return { named, relations, masses, read: linksRead(props.frames, masses) };
}
