import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMovieError,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsControlLimits } from "@automovie/kinematics";

import { finding } from "../../diagnostics/finding";
import type { collectSpaceControlLimits } from "./collectSpaceControlLimits";

/**
 * Evaluate declared space/environment control concurrency limits over a staged motion
 * without modifying any motion. Performs zero reads when `limits` is empty.
 */
export function evaluateSpaceControlLimits(
  props: evaluateSpaceControlLimits.IProps,
): readonly IAutoMovieError[] {
  const { limits, seconds, motion, placed, standsFor, compiledByBody } = props;
  if (limits.length === 0) return [];

  const bodyById = new Map<string, IAutoMovieStagedBody>();
  for (const body of motion.bodies) bodyById.set(body.id, body);

  const occByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
  for (const occ of placed.occurrences) occByKey.set(JSON.stringify(occ.path), occ);

  const openingByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOpening>();
  for (const opening of placed.openings) openingByKey.set(JSON.stringify(opening.path), opening);

  const segmentsByLimit = new Map<
    IAutoMovieEnvironmentControlLimit,
    readonly (string | number)[]
  >();
  for (const item of limits) segmentsByLimit.set(item.limit, item.segments);

  const read = (
    member: IAutoMovieEnvironmentControlLimit.IMember,
  ): IAutoMovieStagedCurve | number | null => {
    const key: string = JSON.stringify(member.thing);
    const bodyId: string | undefined = standsFor.get(key);
    if (bodyId !== undefined) {
      const bodyMotion: IAutoMovieStagedBody | undefined = bodyById.get(bodyId);
      if (bodyMotion === undefined) return null;
      const compiled: IAutoMovieGeometryPartCompiled | undefined = compiledByBody.get(bodyId);
      if (compiled !== undefined) {
        if (!Object.hasOwn(compiled.controls, member.control)) return null;
        const ctrl = compiled.controls[member.control]!;
        const coordIdx: number = findCoordinateIndex(bodyMotion, ctrl.target, ctrl.axisId);
        if (coordIdx < 0) return ctrl.home;
        const curveIdx: number = bodyMotion.coordinates[coordIdx]!;
        return curveIdx >= 0 ? motion.curves[curveIdx]! : bodyMotion.still[coordIdx]!;
      }
      const coordIdx: number = findCoordinateIndex(bodyMotion, member.control, undefined);
      if (coordIdx < 0) return null;
      const curveIdx: number = bodyMotion.coordinates[coordIdx]!;
      return curveIdx >= 0 ? motion.curves[curveIdx]! : bodyMotion.still[coordIdx]!;
    }
    const occ = occByKey.get(key);
    if (occ !== undefined) {
      if (!Object.hasOwn(occ.compiled.controls, member.control)) return null;
      return occ.compiled.controls[member.control]!.home;
    }
    const opening = openingByKey.get(key);
    if (opening !== undefined) {
      if (!Object.hasOwn(opening.compiled.controls, member.control)) return null;
      return opening.compiled.controls[member.control]!.home;
    }
    return null;
  };

  const result = AutoMovieKinematicsControlLimits.check({
    limits: limits.map((item) => item.limit),
    interval: { start: 0, end: seconds },
    read,
  });

  const errors: IAutoMovieError[] = [];
  for (const breach of result.breaches) {
    const segments = segmentsByLimit.get(breach.limit) ?? ["space", "controlLimits"];
    const sources = breach.limit.location ? [breach.limit.location] : [];
    const activeNames: string = breach.activeMembers
      .map((m) => `${m.thing.join("/")}.${m.control}`)
      .join(", ");
    errors.push(
      finding(
        "conflict",
        segments,
        sources,
        [breach.interval.start, breach.interval.end, breach.maxActive],
        `At most ${breach.limit.maxActive} active control(s) for limit "${breach.limit.id}"`,
        `Control limit "${breach.limit.id}" exceeded on [${breach.interval.start.toFixed(4)}, ${breach.interval.end.toFixed(4)}] s: ${breach.activeMembers.length} active (${activeNames}), limit ${breach.limit.maxActive}.`,
        `Keep at most ${breach.limit.maxActive} member control(s) of "${breach.limit.id}" active at the same instant.`,
      ),
    );
  }
  for (const item of result.unresolved) {
    const segments = segmentsByLimit.get(item.limit) ?? ["space", "controlLimits"];
    const sources = item.limit.location ? [item.limit.location] : [];
    const ref: string = `${item.member.thing.join("/")}.${item.member.control}`;
    errors.push(
      finding(
        "reference",
        segments,
        sources,
        ref,
        `A resolvable control for limit "${item.limit.id}"`,
        `Control limit "${item.limit.id}" could not resolve member "${ref}".`,
        "Name an existing placement or replaced body and a public control exported by its model.",
      ),
    );
  }
  return errors;
}

export namespace evaluateSpaceControlLimits {
  export interface IProps {
    readonly limits: readonly collectSpaceControlLimits.IScopedLimit[];
    readonly seconds: number;
    readonly motion: IAutoMovieStagedMotion;
    readonly placed: IAutoMovieGeometryPartSpaceCompiled;
    readonly standsFor: ReadonlyMap<string, string>;
    readonly compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>;
  }
}

function findCoordinateIndex(
  body: IAutoMovieStagedBody,
  target: string,
  axisId: string | undefined,
): number {
  let fallback: number = -1;
  for (let i: number = 0; i < body.rig.coordinates.length; ++i) {
    const coord = body.rig.coordinates[i]!;
    if (coord.of !== target) continue;
    if (axisId !== undefined) {
      if (coord.axis === axisId) return i;
    } else if (coord.axis === null) {
      return i;
    }
    if (fallback < 0) fallback = i;
  }
  return fallback;
}
