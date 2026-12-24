import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IClearanceBody } from "./IClearanceBody";
import type { IClearanceContext } from "./IClearanceContext";
import { certifyPassage } from "./certifyPassage";
import { prepareClearanceBody } from "./prepareClearanceBody";
import { prepareClearanceObstacle } from "./prepareClearanceObstacle";
import { prepareClearanceProp } from "./prepareClearanceProp";

/** Bind each passage once on the final film clock, including windows across repeats. */
export function prepareKeepClear(
  action: IHumanAction,
  reader: Reader,
  context?: IClearanceContext,
): IAutoMovieResult<true, IAutoMovieCompilerFinding, null> {
  const { row, parts } = action;
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const [index, part] of parts.entries()) {
    if (part.type !== "keepClear") continue;
    const { obstacle, regions } = part.props;
    const path: (string | number)[] = [
      "performers",
      row.performer,
      "actions",
      row.action,
      "parts",
      index,
    ];
    function reject(
      kind: string,
      key: string,
      expected: string,
      reason: string,
    ): void {
      errors.push(
        ...motionFailure("motion.clearance", kind, row.action, expected, reason, [...path, key]).errors,
      );
    }
    const before: number = errors.length;
    const starts: Reader.IAnchor[] = row.instants.filter(
      (anchor) => anchor.name === part.props.start,
    );
    const ends: Reader.IAnchor[] = row.instants.filter(
      (anchor) => anchor.name === part.props.end,
    );
    const start: number | undefined = starts[0]?.filmSecond;
    const end: number | undefined = ends[0]?.filmSecond;
    const orderedTimes: boolean = starts.length === 1 && ends.length === 1
      && start !== undefined && end !== undefined
      && start <= end && row.interval.start <= start && end <= row.interval.end
      && reader.interval.start <= start && end <= reader.interval.end;
    if (!orderedTimes)
      reject("timing", "start", "two ordered instants covered by this action and reader",
        "The complete passage could not be placed on the film clock.");
    if (!regions.length)
      reject("parameter", "regions", "at least one surface region", "No region was selected.");
    const supportedObstacle: boolean =
      obstacle.type === "surface"
      || ((obstacle.type === "entity" ||
        obstacle.type === "aperture") &&
        obstacle.entity !== row.performer);
    if (!supportedObstacle)
      reject("service", "obstacle", "a distinct entity, surface or aperture obstacle",
        "This passage needs a different obstacle representation.");
    let gap: number = part.props.gap ?? 0;
    if (part.props.gap === undefined) {
      const margins = row.defaults.filter(
        (use) => use.key === "clearance.margin",
      );
      const margin = margins[0];
      if (margin) {
        const { source, value, unit } = margin;
        if (margins.length !== 1 || unit !== "m" || typeof value !== "number" ||
            source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
          reject("parameter", "gap", "one sourced clearance margin in metres",
            "The declared default cannot establish a clearance margin.");
        else gap = value;
      }
    }
    const validGap: boolean = gap >= 0 && gap < Infinity;
    if (!validGap)
      reject("parameter", "gap", "a finite nonnegative gap in metres", "Invalid clearance gap.");
    if (
      before !== errors.length ||
      start === undefined ||
      end === undefined ||
      obstacle.type === "opening"
    )
      continue;
    const whole: boolean = parts.some((item) => item.type === "flight" && item.props.landing === "body" &&
      item.props.start === part.props.start && item.props.end === part.props.end);
    const actor: IClearanceBody | null = prepareClearanceBody(
      reader,
      row.performer,
      { start, end },
      regions,
      whole,
    );
    if (!actor) {
      reject(
        "reference",
        "regions",
        "every requested carrier and its collision solids",
        "The body has incomplete physical coverage.",
      );
      continue;
    }
    let other: IClearanceBody | null;
    if (obstacle.type === "entity") {
      const prop = context?.snapshot.props.find(
        (candidate) => candidate.id === obstacle.entity,
      );
      if (prop && context) {
        const result: ReturnType<typeof prepareClearanceProp> = prepareClearanceProp(
          reader,
          prop,
          context,
        );
        if (!result.success) {
          errors.push(...result.errors);
          continue;
        }
        other = result.value;
      } else other =
        prepareClearanceBody(reader, obstacle.entity, { start, end });
    } else {
      const result = prepareClearanceObstacle(reader, obstacle, context);
      if (!result.success) {
        errors.push(...result.errors);
        continue;
      }
      other = result.value;
    }
    if (!other) {
      reject(
        "reference",
        "obstacle",
        "a retained obstacle",
        "The selected obstacle has no collision geometry.",
      );
      continue;
    }
    const checked: ReturnType<typeof certifyPassage> = certifyPassage(
      reader,
      row,
      index,
      { start, end },
      gap,
      actor,
      other,
    );
    if (!checked.success) errors.push(...checked.errors);
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: true };
}
