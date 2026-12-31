import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import { CLOSING_ROUNDS } from "./CLOSING_ROUNDS";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { ILoopMeasure } from "./ILoopMeasure";
import type { IPlacedBox } from "./IPlacedBox";
import type { IRelationFinding } from "./IRelationFinding";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationPair } from "./IRelationPair";
import type { IRelationTask } from "./IRelationTask";
import type { IRigBox } from "./IRigBox";
import { boundLinkReach } from "./boundLinkReach";
import { closeLoops } from "./closeLoops";
import { emptyBox } from "./emptyBox";
import { measureLoop } from "./measureLoop";
import { readBoxValues } from "./readBoxValues";
import { resolveRigBox } from "./resolveRigBox";
import { spreadCoordinates } from "./spreadCoordinates";
import { varyLinks } from "./varyLinks";

/**
 * Prove the pairs of one group over all values of their coordinates.
 *
 * The root stands at the origin, because no relation within a rig depends on its place.
 * Where loops have to close, the proof moves a point until they do, so that a pose which
 * misses the gap is one that the rig can take.
 *
 * @param most Greatest number of poses, at least 1.
 * @param errors Receives what the proof could not take as it was asked.
 * @returns A finding for each pair, and how many poses were placed.
 */
export function proveGroup(
  { rig, bodies, numbers }: IRelationTask,
  { pairs, coordinates }: IRelationGroup,
  box: IRigBox,
  slack: number,
  most: number,
  errors: StagedFinding[],
): { readonly findings: readonly IRelationFinding[]; readonly placed: number } {
  const spread: ICoordinateSpread = spreadCoordinates(
    box,
    Float64Array.from(box.domain, ({ from }) => from),
    Float64Array.from(box.domain, ({ to }) => to),
  );
  const loops: readonly ILoopMeasure[] = coordinates.loops.flatMap(({ loop }) =>
    measureLoop(rig, loop, spread),
  );
  const skip: Uint8Array = skipLinks();
  const resolution: Float64Array = resolveRigBox(
    box,
    Math.max(...pairs.map(reachOf)),
    slack,
  );
  let placed: number = 0;
  // The proof asks about the centre and both halves of each axis between
  // excluding a box and measuring its whole extent. Keep only that box.
  let current = spread;
  const bounds = (from: Float64Array, to: Float64Array): ICoordinateSpread =>
    box.parameters.every((axis, i) => current.low[axis] === from[i] && current.high[axis] === to[i])
      ? current
      : spreadCoordinates(box, from, to);
  /** Poses that one point needs until all loops are closed. */
  const closing: number = CLOSING_ROUNDS + 1;
  const proof: ReturnType<typeof AutoMoviePhysicsClearanceProof.prove> = AutoMoviePhysicsClearanceProof.prove({
    bodies,
    pairs: pairs.map(askedOf),
    domain: box.domain,
    place,
    vary: (from, to, out) => varyLinks(box, bounds(from, to), out),
    empty: (from, to) => {
      const part = bounds(from, to);
      if (from !== to) current = part;
      return emptyBox(box, part);
    },
    closed: loops.map((
      { a, b, ballA, ballB, read },
    ): AutoMoviePhysicsClearanceProof.IMeasured => ({ type: "measured", a, b, gap: 0, ballA, ballB, read, relative: true })),
    // Once the poses are used up a point stays where it is.
    close: (at, open) => placed + closing > most ? at : closeLoops(loops, box, (
      point,
    ) => sweep(point, true), resolution, at, open),
    slack,
    resolution,
    until: "whole",
    most,
  });
  if (!proof.success) errors.push(...proof.errors);
  const findings: readonly IRelationFinding[] = pairs.map((pair, index) => ({
    pair,
    coordinates,
    box,
    resolution,
    answer: proof.value[index]!,
    spent: placed >= most,
    untested: false,
    doubt: null,
  }));
  return { findings, placed };

  function askedOf({ type, a, b, gap, measure }: IRelationPair): Asked {
    if (type === "measured") return { ...measure!, type, gap, relative: true };
    return { type, a: numbers.get(a)!, b: numbers.get(b)!, gap };
  }

  function sweep(at: Float64Array, derivatives: boolean): IPlacedBox {
    ++placed;
    const values: Float64Array = readBoxValues(box, at);
    const pose: IAutoMovieResolvedPose.IBody = {
      body: 0,
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      values,
      velocity: null,
      rates: null,
    };
    return { values, swept: sweepFrames(rig, pose, skip, false, derivatives) };
  }
  function place(at: Float64Array, out: Float64Array): void {
    out.set(sweep(at, false).swept.frames);
    // A piece stands where its link does.
    for (
      let link: number = rig.links.length;
      link < bodies.links.length;
      ++link
    )
      out.copyWithin(7 * link, 7 * bodies.links[link]!.parent, 7 * bodies.links[link]!.parent + 7);
  }

  /** Mark all links but those that a pair or a loop reads, and what carries them. */
  function skipLinks(): Uint8Array {
    const marks: Uint8Array = new Uint8Array(rig.links.length).fill(1);
    for (
      const link of
      [...pairs.flatMap(({ a, b }) => [a.link, b.link]), ...loops.flatMap((
      { a, b },
    ) => [a, b])]
    )
      for (
        let above: number = link;
        above >= 0;
        above = rig.links[above]!.parent
      )
        marks[above] = 0;
    return marks;
  }

  /** How far the farthest point of a pair can be from any joint between both links. */
  function reachOf({ a, b, measure }: IRelationPair): number {
    return boundLinkReach(rig, a.link, b.link, spread) + (measure === null
      ? sizeOf(numbers.get(a)!) + sizeOf(numbers.get(b)!)
      : ballOf(measure.ballA) + ballOf(measure.ballB));
  }
  /** A ground has no end, and none of its points counts, because it cannot be bounded when it turns. */
  function sizeOf(piece: number): number {
    const radius: number = bodies.balls[4 * piece + 3]!;
    return radius === Infinity
      ? 0
      : AutoMovieGeometryMath.hypot(bodies.balls[4 * piece]!, bodies.balls[4 * piece + 1]!, bodies.balls[4 * piece + 2]!) + radius;
  }
  function ballOf(
    { centre, radius }: AutoMoviePhysicsClearanceProof.IBall,
  ): number {
    return AutoMovieGeometryMath.hypot(centre.x, centre.y, centre.z) + radius;
  }
}

type Asked = AutoMoviePhysicsClearanceProof.IPair | AutoMoviePhysicsClearanceProof.IMeasured;
