import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import type { IBoxed } from "../edge-passing/IBoxed";
import { NOWHERE } from "../edge-passing/NOWHERE";
import { farthestCorner } from "../edge-passing/farthestCorner";
import { joinBoxes } from "../edge-passing/joinBoxes";
import { layBoxes } from "../edge-passing/layBoxes";
import { roundOutward } from "../edge-passing/roundOutward";
import { widenBox } from "../edge-passing/widenBox";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { originReach } from "../mass-leading/originReach";
import { reachOf } from "../mass-leading/reachOf";
import { writeLoosePiece } from "../staged-motion/writeLoosePiece";

type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;

/**
 * Tell in which boxes of the world the loose matter of each body stayed in a finished movement.
 *
 * Every point follows cubics between the stored steps, so the hulls of these bound it. The error of the cubics,
 * the thickness of the matter and what it carries are laid around them. So the boxes hold what the run has done,
 * whatever force, contact or cut made it do so. Matter that is stored in the axes of a link gets no place in the world
 * here, and is bounded by its distance from that link around the boxes of its body.
 *
 * @param boxOf The boxes of `boxesOfBodies` for the same pieces.
 * @returns For each body the boxes by the number of the loose part. A part that no run has stored has none.
 */
export function boxesOfMatter(
  { passes, staging, schedule: { phases } }: Pick<ITimed, "passes" | "staging" | "schedule">,
  { pieces, runs }: Pick<IMovement, "pieces" | "runs">,
  boxOf: (body: number) => IBoxes,
): readonly ReadonlyMap<number, IBoxes>[] {
  const found: readonly Map<number, IBoxes>[] = staging.bodies.map(() => new Map());
  const whole: IAutoMovieMotionInterval = {
    start: phases[0]!.interval.start,
    end: phases.at(-1)!.interval.end,
  };
  const beyond: Map<number, (link: number) => number> = new Map();
  for (const { run } of runs)
    for (const { body, parts } of run.loose) {
      const boxed: Map<number, IBoxed[]> = new Map();
      for (const block of parts) {
        const loose: IAutoMovieRigLoose | undefined = staging.bodies[body]!.rig.rig.loose?.[block.part];
        if (loose === undefined || loose.type === "joints") continue;
        const own: IBoxed[] = boxed.get(block.part) ?? [];
        boxed.set(block.part, own);
        for (const one of boxesOfBlock(body, block, roundOutward(thicknessOf(loose) + block.error, true)))
          own.push(one);
      }
      for (const [part, own] of boxed)
        found[body]!.set(
          part,
          joinBoxes(layBoxes(whole, own.sort((a, b) => a.start - b.start)), found[body]!.get(part)),
        );
    }
  return found;

  function boxesOfBlock(
    body: number,
    block: IAutoMovieStagedLoose,
    around: number,
  ): readonly IBoxed[] {
    const { interval, link, step } = block;
    const steps: number = Math.max(1, block.places.length / (3 * block.points) - 1);
    const hulls: readonly IBoxed[] = Array.from({ length: steps }, (_, at): IBoxed => ({
      start: at === 0 ? interval.start : Math.min(interval.start + at * step, interval.end),
      end: at === steps - 1 ? interval.end : Math.min(interval.start + (at + 1) * step, interval.end),
      box: hullOf(block, at),
    }));
    if (link < 0) return hulls.map((one) => ({ ...one, box: widenBox(one.box, around) }));
    let arm: number = 0;
    for (const { box } of hulls) arm = Math.max(arm, farthestCorner(box));
    let beyondOf: ((link: number) => number) | undefined = beyond.get(body);
    if (beyondOf === undefined) beyond.set(body, (beyondOf = prepareBeyond(body)));
    // The boxes of the body reach as far as its solids, so only the rest of the way lies outside of them.
    const by: number = Math.max(0, roundOutward(beyondOf(link) + roundOutward(arm + around, true), true));
    const { times, boxes }: IBoxes = boxOf(body);
    const placed: IBoxed[] = [];
    for (let at: number = 0; at < times.length - 1; ++at) {
      const start: number = Math.max(times[at]!, interval.start);
      const end: number = Math.min(times[at + 1]!, interval.end);
      const box: readonly number[] = Array.from(boxes.subarray(6 * at, 6 * at + 6));
      // Where the body is nowhere, nothing hangs on it either.
      if (start < end && box[0]! <= box[3]!) placed.push({ start, end, box: widenBox(box, by) });
    }
    return placed;
  }

  /**
   * How much farther the origin of a link of a body can be from its root than any of its solids, metres. It is
   * negative where solids reach beyond that link. A link that came off is no more bound to the root. Its origin is still
   * within the boxes of the body.
   */
  function prepareBeyond(body: number): (link: number) => number {
    if (pieces.some((piece: IAutoMovieResolvedPieces) => piece.body === body && (piece.parted ?? []).length > 0))
      return () => 0;
    const { rig } = staging.bodies[body]!;
    const reach: number = reachOf(passes, rig);
    // A body without an end has boxes without an end.
    if (reach === Infinity) return () => 0;
    const farOf: ReturnType<typeof originReach> = originReach(passes, rig, 0);
    return (link) => roundOutward(farOf(link) - reach, true);
  }
}

/** The box of all points of a block from one step to the next, in the axes in which they are stored. */
function hullOf(block: IAutoMovieStagedLoose, at: number): readonly number[] {
  const box: number[] = [...NOWHERE];
  const piece: Float64Array = new Float64Array(12);
  const seconds: number = roundOutward(block.step, true);
  for (let point: number = 0; point < block.points; ++point) {
    writeLoosePiece(block, at, point, piece);
    for (let axis: number = 0; axis < 3; ++axis) {
      const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(piece, 4 * axis, seconds);
      box[axis] = Math.min(box[axis]!, min);
      box[3 + axis] = Math.max(box[3 + axis]!, max);
    }
  }
  return box;
}

/** Metres by which matter and what lies on it stand out from its points. */
function thicknessOf(loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>): number {
  let thickness: number = loose.type === "cord" ? loose.radius : loose.type === "sheet" ? loose.thickness / 2 : 0;
  for (const { reach = 0 } of loose.carries ?? []) thickness = Math.max(thickness, reach);
  return thickness;
}
