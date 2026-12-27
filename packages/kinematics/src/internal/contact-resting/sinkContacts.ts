import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedPieces,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsPressing } from "@automovie/physics";

import { statedMost } from "../curve-writing/statedMost";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import type { IBearing } from "../mass-leading/IBearing";
import { bearingWeights } from "../mass-leading/bearingWeights";
import { prepareNamed } from "../rig-asking/prepareNamed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { addressKey } from "../staging-reading/addressKey";

/**
 * Find how deep each contact goes into matter that gives way by measured rows.
 *
 * It is one reading of the rows, under the greatest weight that the contact bears in its time, over the
 * smaller one of both patches. The depth stays the same as long as the contact lasts, and the surface shows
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
  const gravity: IAutoMovieVector3 = staging.staging.gravity;
  const pull: number = AutoMovieGeometryVector3.length(gravity);
  /** What the relations of a phase bear, worked out where a contact asks for it. */
  const weights: Map<number, ReadonlyMap<number, IBearing>> = new Map();
  const material = prepareNamed<IAutoMovieRigMaterial>();
  const side = (frame: IAutoMovieResolvedFrame): ISide => sideOf(
    staging.bodies,
    frame,
    material,
  );
  const weightsIn = (phase: number): ReadonlyMap<number, IBearing> => {
    const before: ReadonlyMap<number, IBearing> | undefined = weights.get(
      phase,
    );
    if (before !== undefined) return before;
    const { interval, relations }: IAutoMovieResolvedPhase = phases[phase]!;
    const second: number = interval.start + (interval.end - interval.start) / 2;
    const found: readonly IBearing[] = bearingWeights(
      staging,
      relations,
      (relation: number, bearer: 0 | 1): number =>
        leanOf(side(staging.statements[relation]!.frames[bearer]!), second),
    );
    const indexed: Map<number, IBearing> = new Map();
    for (const entry of found)
      if (!indexed.has(entry.relation)) indexed.set(entry.relation, entry);
    weights.set(phase, indexed);
    return indexed;
  };

  for (const [number, resolved] of staging.statements.entries()) {
    const { statement, address, frames, from } = resolved;
    if (statement.type !== "relation" || statement.hold?.y !== undefined)
      continue;
    const sides: readonly ISide[] = frames.slice(0, 2).map(side);
    if (sides.every(({ material }) => material?.pressed === undefined))
      continue;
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
    const areas: readonly number[] = sides.flatMap(({ surface }) =>
      surface?.type === "patch" ? [areaOf(surface.outline)] : [],
    );
    if (areas.length === 0) {
      miss(
        "Neither side of this contact is a patch, so nobody knows the area that bears.",
        "Give one of the sites a patch, or hold the direction along the normal at a depth.",
      );
      continue;
    }

    let force: number | null = statement.load?.type === "force"
      ? statedMost(statement.load.normal)
      : 0;
    if (statement.load?.type !== "force")
      for (const [phase, { interval }] of phases.entries()) {
        if (
          !overlapInTime(interval, statementInterval(staging, seconds, number))
        )
          continue;
        const borne: IBearing | undefined = weightsIn(phase).get(number);
        if (borne === undefined || force === null) continue;
        force = borne.normal === null
          ? null
          : Math.max(force, borne.normal);
      }
    if (force === null) {
      miss(
        "Nobody has stated the mass of what this contact bears.",
        "State the masses, or the force of the contact.",
      );
      continue;
    }
    const pressed: ReturnType<typeof AutoMoviePhysicsPressing.press> = AutoMoviePhysicsPressing.press(
      {
        materials: [sides[0]!.material, sides[1]!.material],
        force,
        area: Math.min(...areas),
      },
    );
    findingsOf(pressed).forEach((finding) =>
      passes.tell(placeFinding(staging, number, finding)),
    );
    const depth: number = pressed.value.depths[0] + pressed.value.depths[1];
    if (depth > 0) sunk.set(key, depth);
  }
  return sunk;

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
    if (pull === 0) return 0;
    const up: number = -AutoMovieGeometryVector3.dot(normal, gravity) / pull;
    // A quarter turn may leave a rounding residual in the rotated unit vector and dot product.
    if (Math.abs(up) <= 8 * Number.EPSILON) return 0;
    // Only the normal of a site is known to point out of its body.
    return site === null ? Math.abs(up) : Math.max(0, up);
  }
}

/** One side of a contact. */
interface ISide {
  /** The site itself where the frame only turns or shifts it, else the frame. */
  readonly frame: IAutoMovieResolvedFrame;
  readonly site: IAutoMovieRigSite | null;
  readonly surface: IAutoMovieRigSite["surface"] | null;

  /** `null` where the site has a surface and nobody states what it is made of. */
  readonly material: IAutoMovieRigMaterial | null;
}

/** What a frame without a site is made of. It is a place and no matter, so nothing presses it in. */
const RIGID: IAutoMovieRigMaterial = { id: "" };

function sideOf(
  bodies: ITimed["staging"]["bodies"],
  frame: IAutoMovieResolvedFrame,
  material: ReturnType<typeof prepareNamed<IAutoMovieRigMaterial>>,
): ISide {
  if (frame.type === "derived" && frame.rule.type === "offset")
    return sideOf(bodies, frame.of[0]!, material);
  const none: ISide = { frame, site: null, surface: null, material: RIGID };
  if (frame.type !== "fixed" || frame.body === -1 || frame.site === -1)
    return none;
  const { sites = [], materials = [] } = bodies[frame.body]!.rig.rig;
  const site: IAutoMovieRigSite | undefined = sites[frame.site];
  return site === undefined
    ? none
    : {
        frame: site.on.type === "loose"
          ? frame
          : { ...frame, transform: site.on.frame },
        site,
        surface: site.surface,
        material: site.material === undefined
          ? null
          : (material(materials, site.material) ?? null),
      };
}

/** Square metres in an outline that does not cross itself. */
function areaOf(
  outline: readonly { readonly x: number; readonly z: number }[],
): number {
  return Math.abs(
    outline.reduce((sum, { x, z }, index) => {
      const next = outline[(index + 1) % outline.length]!;
      return sum + (x * next.z - next.x * z) / 2;
    }, 0),
  );
}
