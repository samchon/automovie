import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsPressing } from "@automovie/physics";

import type { IBearing } from "./IBearing";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { addressKey } from "./addressKey";
import { bearingWeights } from "./bearingWeights";
import { findingsOf } from "./findingsOf";
import { frameMotion } from "./frameMotion";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { stagingFinding } from "./stagingFinding";
import { statedMost } from "./statedMost";
import { statementInterval } from "./statementInterval";
import { touchedArea } from "./touchedArea";

/**
 * Find how deep each contact goes into matter that gives way by measured rows.
 *
 * It is read from the rows, under the greatest weight that the contact bears in its time, over the
 * smaller area that one of both surfaces shows. That of a round body grows as it goes in, so its depth is the one at
 * which the rows give the same. The depth stays the same as long as the contact lasts, and the surface shows
 * it by the overlap. Whoever states a value along the normal keeps that one, and so does a contact whose
 * sites state it.
 *
 * Only the weight counts and no speed, so a landing goes no deeper than a stand. A stated force counts in
 * place of the weight.
 *
 * @param pieces The movement as it is stated, which tells how the surfaces lean.
 * @param known Depths that were found before, by `addressKey`. A contact that has begun before the begin of
 *   the plan keeps its own.
 * @returns Metres for each contact that goes in, by `addressKey`.
 */
export function sinkContacts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  known: ReadonlyMap<string, number>,
): ReadonlyMap<string, number> {
  const { passes, staging, schedule } = timed;
  const { seconds, phases } = schedule;
  const sunk: Map<string, number> = new Map();
  /** What the relations of a phase bear, worked out where a contact asks for it. */
  const weights: Map<number, readonly IBearing[]> = new Map();
  const weightsIn = (phase: number): readonly IBearing[] => {
    const found: readonly IBearing[] = weights.get(phase) ??
      bearingWeights(staging, phases[phase]!.relations);
    weights.set(phase, found);
    return found;
  };

  for (const [number, resolved] of staging.statements.entries()) {
    const { statement, address, frames, from } = resolved;
    if (statement.type !== "relation" || statement.hold?.y !== undefined)
      continue;
    const sides: readonly ISide[] = frames.slice(0, 2).map((frame) =>
      sideOf(staging.bodies, frame),
    );
    if (sides.every(({ material }) => material?.pressed === undefined)) continue;
    const key: string = addressKey(address);
    const before: number | undefined = known.get(key);
    if (before !== undefined && seconds[from]! < seconds[timed.begin]!) {
      sunk.set(key, before);
      continue;
    }
    const miss = (reason: string, fix: string): void =>
      passes.tell(placeFinding(staging, number, stagingFinding({
        kind: "uncalculated",
        severity: "warning",
        segments: [],
        value: null,
        expected: "A load and an area for a contact with matter that gives way",
        reason: `${reason} So neither goes into the other.`,
        fix,
      })));
    /** The area at a depth, or `null` where no surface shows any. What is as wide as the ground tells none. */
    const areaAt = (depth: number): number | null => {
      const areas: readonly number[] = sides.flatMap(({ site, solid }) => {
        const area: number | null = site === null ? null : touchedArea(site, solid, depth);
        return area === null || area === Infinity ? [] : [area];
      });
      return areas.length === 0 ? null : Math.min(...areas);
    };
    if (areaAt(0) === null) {
      miss(
        "Neither side of this contact has a surface that shows an area, so nobody knows the one that bears.",
        "Give one of the sites a patch, a round line or a solid, or hold the direction along the normal at a depth.",
      );
      continue;
    }

    let force: number | null = statement.load?.type === "force"
      ? statedMost(statement.load.normal)
      : 0;
    if (statement.load?.type !== "force")
      for (const [phase, { interval }] of phases.entries()) {
        if (!overlapInTime(interval, statementInterval(staging, seconds, number)))
          continue;
        const borne: IBearing | undefined = weightsIn(phase).find(
          ({ relation }) => relation === number,
        );
        if (borne === undefined || force === null) continue;
        force = borne.weight === null
          ? null
          : Math.max(force, borne.weight * leanOf(sides[borne.bearer]!, (interval.start + interval.end) / 2));
      }
    if (force === null) {
      miss(
        "Nobody has stated the mass of what this contact bears.",
        "State the masses, or the force of the contact.",
      );
      continue;
    }
    const load: number = force;
    const pressOver = (depth: number): ReturnType<typeof AutoMoviePhysicsPressing.press> =>
      AutoMoviePhysicsPressing.press({
        materials: [sides[0]!.material, sides[1]!.material],
        force: load,
        area: areaAt(depth)!,
      });
    const pressed: ReturnType<typeof pressOver> = pressOver(settleDepth(pressOver));
    findingsOf(pressed).forEach((finding) =>
      passes.tell(placeFinding(staging, number, finding)),
    );
    const depth: number = pressed.value.depths[0] + pressed.value.depths[1];
    if (depth > 0) sunk.set(key, depth);
  }
  return sunk;

  /** The depth at which the surfaces show the area under which the load goes in just as far. */
  function settleDepth(
    pressOver: (depth: number) => ReturnType<typeof AutoMoviePhysicsPressing.press>,
  ): number {
    const reached = (depth: number): number => {
      const { depths: [a, b] } = pressOver(depth).value;
      return a + b;
    };
    // It goes in the farthest over the least area, and a greater one never lets it go farther.
    let [least, most]: [number, number] = [0, reached(0)];
    if (reached(most) === most) return most;
    while (most - least > staging.staging.tolerance.distance / FINER) {
      const middle: number = (least + most) / 2;
      if (reached(middle) > middle) least = middle;
      else most = middle;
    }
    return most;
  }

  /** Which share of a weight presses along the normal of what bears it. */
  function leanOf({ frame, site }: ISide, second: number): number {
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frame],
      second,
      "right",
    );
    // What has no place yet is taken to lie level.
    if (!placed.success) return 1;
    const normal = AutoMovieGeometryQuaternion.rotateVector(
      placed.value[0]!.at.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const { gravity } = staging.staging;
    const pull: number = AutoMovieGeometryVector3.length(gravity);
    if (pull === 0) return 0;
    const up: number = -AutoMovieGeometryVector3.dot(normal, gravity) / pull;
    // Only the normal of a site is known to point out of its body.
    return site === null ? Math.abs(up) : Math.max(0, up);
  }
}

/** Part of the tolerance of a place to which a depth is found, so that nothing else has to know of its error. */
const FINER: number = 64;

/** One side of a contact. */
interface ISide {
  /** The site itself where the frame only turns or shifts it, else the frame. */
  readonly frame: IAutoMovieResolvedFrame;
  readonly site: IAutoMovieRigSite | null;
  /** The solid whose surface the site has, or `null`. */
  readonly solid: IAutoMovieRigSolid | null;
  readonly material: IAutoMovieRigMaterial | null;
}

function sideOf(
  bodies: ITimed["staging"]["bodies"],
  frame: IAutoMovieResolvedFrame,
): ISide {
  if (frame.type === "derived" && frame.rule.type === "offset")
    return sideOf(bodies, frame.of[0]!);
  const none: ISide = { frame, site: null, solid: null, material: null };
  if (frame.type !== "fixed" || frame.body === -1 || frame.site === -1)
    return none;
  const { sites = [], materials = [], links } = bodies[frame.body]!.rig.rig;
  const site: IAutoMovieRigSite | undefined = sites[frame.site];
  return site === undefined
    ? none
    : {
        frame,
        site,
        solid: solidOf(site, links),
        material: materials.find(({ id }) => id === site.material) ?? null,
      };
}

function solidOf(
  { surface }: IAutoMovieRigSite,
  links: IAutoMovieRig["links"],
): IAutoMovieRigSolid | null {
  if (surface.type !== "solid") return null;
  return links.flatMap(({ solids }) => solids).find(({ id }) => id === surface.solid) ?? null;
}
