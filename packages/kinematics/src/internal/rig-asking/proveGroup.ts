import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { ILoopMeasure } from "./ILoopMeasure";
import type { IRelationFinding } from "./IRelationFinding";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationPair } from "./IRelationPair";
import type { IRelationTask } from "./IRelationTask";
import type { IRigBox } from "./IRigBox";
import { boundLinkReach } from "./boundLinkReach";
import { closeLoops } from "./closeLoops";
import { emptyBox } from "./emptyBox";
import { findWitness } from "./findWitness";
import { measureLoop } from "./measureLoop";
import { readBoxValues } from "./readBoxValues";
import { resolveRigBox } from "./resolveRigBox";
import { spreadCoordinates } from "./spreadCoordinates";
import { varyLinks } from "./varyLinks";

type Asked = AutoMoviePhysicsClearanceProof.IPair | AutoMoviePhysicsClearanceProof.IMeasured;
type Conditions = Pick<AutoMoviePhysicsClearanceProof.IProps, "empty" | "closed">;

/**
 * Prove the pairs of one group over all values of their coordinates.
 *
 * The root stands at the origin, because no relation within a rig depends on its place.
 * Where loops have to close and the proof names parts without a pose that misses the gap,
 * such a pose is looked for beside them.
 *
 * @param most Greatest number of poses, at least 1.
 * @returns A finding for each pair, and how many poses were placed.
 */
export function proveGroup(
  { rig, bodies, numbers }: IRelationTask,
  { pairs, coordinates }: IRelationGroup,
  box: IRigBox,
  slack: number,
  most: number,
): IAutoMovieStagingResult<{ readonly findings: readonly IRelationFinding[]; readonly placed: number }> {
  const spread: ICoordinateSpread = spreadCoordinates(box, Float64Array.from(box.domain, ({ from }) => from), Float64Array.from(box.domain, ({ to }) => to));
  const loops: readonly ILoopMeasure[] = coordinates.loops.flatMap(({ loop }) => measureLoop(rig, loop, spread));
  const skip: Uint8Array = skipLinks();
  const resolution: Float64Array = resolveRigBox(box, Math.max(...pairs.map(reachOf)), slack);
  const conditions: Conditions = {
    empty: (from, to) => emptyBox(box, from, to),
    closed: loops.map(({ a, b, ballA, ballB, read }): AutoMoviePhysicsClearanceProof.IMeasured => ({ type: "measured", a, b, gap: 0, ballA, ballB, read })),
  };
  let placed: number = 0;
  const proof: IAutoMovieStagingResult<readonly AutoMoviePhysicsClearanceProof.IAnswer[]> = prove(pairs, conditions, box.domain, most);
  if (!proof.success) return proof;
  const spent: boolean = placed >= most;
  const findings: IRelationFinding[] = [];
  for (const [index, pair] of pairs.entries()) {
    const found: AutoMoviePhysicsClearanceProof.IAnswer = proof.value[index]!;
    // What is not tested at all would not become true by a pose.
    const answer: AutoMoviePhysicsClearanceProof.IAnswer = found.type !== "undecided" || loops.length === 0 || coordinates.untold !== null ? found : findWitness(
      found,
      (at) => readAt(pair, {}, at),
      (at) => closeLoops(loops, box, place, bodies.links.length, resolution, at),
      (at) => readAt(pair, conditions, at),
      () => most - placed,
    );
    findings.push({ pair, coordinates, box, resolution, answer, spent: spent || placed >= most, doubt: null });
  }
  return { success: true, value: { findings, placed } };

  function prove(asked: readonly IRelationPair[], under: Conditions, domain: readonly AutoMoviePhysicsClearanceProof.IRange[], poses: number): IAutoMovieStagingResult<readonly AutoMoviePhysicsClearanceProof.IAnswer[]> {
    return AutoMoviePhysicsClearanceProof.prove({
      ...under,
      bodies,
      pairs: asked.map(askedOf),
      domain,
      place,
      vary: (from, to, out) => varyLinks(box, from, to, out),
      slack,
      resolution,
      until: "whole",
      most: poses,
    });
  }

  /** Read one pair at one point: a box without a width. */
  function readAt(pair: IRelationPair, under: Conditions, at: Float64Array): AutoMoviePhysicsClearanceProof.IWorst | null {
    const read: IAutoMovieStagingResult<readonly AutoMoviePhysicsClearanceProof.IAnswer[]> = prove([pair], under, Array.from(at, (value) => ({ from: value, to: value })), 1);
    if (!read.success) return null;
    const span: AutoMoviePhysicsClearanceProof.ISpan | undefined = read.value[0]!.spans[0];
    return span === undefined ? null : span.worst;
  }

  function askedOf({ type, a, b, gap, measure }: IRelationPair): Asked {
    if (type === "measured") return { ...measure!, type, gap };
    return { type, a: numbers.get(a)!, b: numbers.get(b)!, gap };
  }

  function place(at: Float64Array, out: Float64Array): void {
    ++placed;
    const pose: IAutoMovieResolvedPose.IBody = {
      body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: readBoxValues(box, at), velocity: null, rates: null,
    };
    const { frames } = sweepFrames(rig, pose, skip, false);
    out.set(frames);
    // A piece stands where its link does.
    for (let link: number = rig.links.length; link < bodies.links.length; ++link)
      out.copyWithin(7 * link, 7 * bodies.links[link]!.parent, 7 * bodies.links[link]!.parent + 7);
  }

  /** Mark all links but those that a pair or a loop reads, and what carries them. */
  function skipLinks(): Uint8Array {
    const marks: Uint8Array = new Uint8Array(rig.links.length).fill(1);
    for (const link of [...pairs.flatMap(({ a, b }) => [a.link, b.link]), ...loops.flatMap(({ a, b }) => [a, b])])
      for (let above: number = link; above >= 0; above = rig.links[above]!.parent) marks[above] = 0;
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
    return radius === Infinity ? 0 : Math.hypot(bodies.balls[4 * piece]!, bodies.balls[4 * piece + 1]!, bodies.balls[4 * piece + 2]!) + radius;
  }
  function ballOf({ centre, radius }: AutoMoviePhysicsClearanceProof.IBall): number {
    return Math.hypot(centre.x, centre.y, centre.z) + radius;
  }
}
