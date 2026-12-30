import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { linkChain } from "../motion-measuring/linkChain";
import type { ISweptLinks } from "../tree-sweep/ISweptLinks";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { IReachChain } from "./IReachChain";
import type { ReachStep } from "./ReachStep";
import { readReachJoint } from "./readReachJoint";

/**
 * Walk from one frame up to the first link that carries both, and down to the other one.
 *
 * On the way upward the frame behind a joint is the parent. It moves against the child as
 * the child moves against it, in the other sense.
 */
export function chainBetween(
  { rig, from, to, free, values }: AutoMovieKinematicsReach.IProps,
): IReachChain {
  const may: ReadonlySet<number> | null = free === null ? null : new Set(free);
  const up: readonly number[] = linkChain(rig, from.link);
  const down: readonly number[] = linkChain(rig, to.link);
  const skip: Uint8Array = new Uint8Array(rig.links.length).fill(1);
  for (let i: number = 0; i < down.length; ++i) skip[down[i]!] = 0;
  let common: number = 0;
  for (let i: number = 0; i < up.length; ++i) {
    const link: number = up[i]!;
    if (skip[link] === 0) {
      common = link;
      break;
    }
  }
  for (let i: number = 0; i < up.length; ++i) skip[up[i]!] = 0;
  // Populate only coordinates belonging to links on the swept paths to avoid scanning off-chain coordinates.
  const posed: Float64Array = new Float64Array(rig.coordinates.length);
  const fillLink = (link: number): void => {
    const { first, count } = rig.links[link]!;
    if (first < 0 || count <= 0) return;
    for (let offset: number = 0; offset < count; ++offset) {
      const index: number = first + offset;
      posed[index] = may === null || may.has(index)
        ? rig.coordinates[index]!.rest
        : values[index]!;
    }
  };
  for (let i: number = 0; i < down.length; ++i) fillLink(down[i]!);
  for (let i: number = 0; i < up.length; ++i) {
    const link: number = up[i]!;
    if (link === common) break;
    fillLink(link);
  }
  const root = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const swept: ISweptLinks = sweepFrames(
    rig,
    { body: 0, root, values: posed, velocity: null, rates: null },
    skip,
    false,
  );
  const steps: ReachStep[] = [];
  let turn: number = 0;
  for (
    let link: number = from.link;
    link !== common;
    link = rig.links[link]!.parent
  ) {
    const joint = readReachJoint(rig, link, swept, posed, may);
    turn += joint.turn;
    for (let i: number = joint.steps.length - 1; i >= 0; --i) {
      const step: ReachStep = joint.steps[i]!;
      steps.push(step.type === "swing" ? step : { ...step, least: -step.most, most: -step.least });
    }
  }
  const commonAt: number = down.indexOf(common);
  for (let i: number = commonAt - 1; i >= 0; --i) {
    const joint = readReachJoint(rig, down[i]!, swept, posed, may);
    turn += joint.turn;
    for (let j: number = 0; j < joint.steps.length; ++j)
      steps.push(joint.steps[j]!);
  }

  const out = new Float64Array(3);
  const place = (
    { link, transform: { position } }: IAutoMovieResolvedRig.IFixed,
  ): IAutoMovieVector3 => {
    AutoMovieGeometryRotationVectorOperations.turnVector(
      swept.frames,
      7 * link + 3,
      position.x,
      position.y,
      position.z,
      out,
      0,
    );
    return {
      x: swept.frames[7 * link]! + out[0]!,
      y: swept.frames[7 * link + 1]! + out[1]!,
      z: swept.frames[7 * link + 2]! + out[2]!,
    };
  };
  return { from: place(from), to: place(to), steps, turn };
}
