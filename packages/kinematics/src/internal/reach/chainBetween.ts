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
  const posed: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }, index: number): number => (may === null || may.has(index)
      ? rest
      : values[index]!),
  );
  const root = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const up: readonly number[] = linkChain(rig, from.link);
  const down: readonly number[] = linkChain(rig, to.link);
  const common: number = up.find((link: number) => down.includes(link))!;
  const skip: Uint8Array = new Uint8Array(rig.links.length).fill(1);
  for (const link of [...up, ...down]) skip[link] = 0;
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
    for (const step of joint.steps.slice().reverse())
      steps.push(step.type === "swing" ? step : { ...step, least: -step.most, most: -step.least });
  }
  for (const link of down.slice(0, down.indexOf(common)).reverse()) {
    const joint = readReachJoint(rig, link, swept, posed, may);
    turn += joint.turn;
    steps.push(...joint.steps);
  }

  const place = (
    { link, transform: { position } }: IAutoMovieResolvedRig.IFixed,
  ): IAutoMovieVector3 => {
    const out: Float64Array = new Float64Array(3);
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
