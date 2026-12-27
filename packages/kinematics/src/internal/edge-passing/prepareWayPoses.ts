import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { readPose } from "../frame-moving/readPose";
import { holderLink } from "../frame-owners/holderLink";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { groupPieces } from "../piece-joining/groupPieces";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { IWayPose } from "./IWayPose";

/**
 * Bind how all bodies stand on their way at a second.
 *
 * Whatever leaves this way, each body and each choice of its joints, leaves it from the same pose. So
 * every scheduled second is read once for all of them. Keep it only up to
 * the last search that can ask for it. Additional probes used to fit a
 * held joint retain only the last pose.
 *
 * @param first Number of the first link of each body among all links.
 */
export function prepareWayPoses(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  first: Int32Array,
  plan?: { readonly bodies: ReadonlySet<number>; readonly seconds: readonly (readonly number[])[] },
): IWayPoses {
  const size: number = 7 *
    staging.bodies.reduce((sum, one) => sum + one.rig.links.length, 0);
  const findings: IPasses.IFinding[] = [];
  const bodies = new Set(plan?.bodies ?? staging.bodies.keys());
  if (plan) {
    const byBody = groupPieces(pieces);
    for (const body of bodies)
      for (const { holder } of byBody.get(body) ?? []) {
        if (holder === -1) continue;
        const parent = holderLink(staging, body, holder);
        if (parent && parent.body !== -1) bodies.add(parent.body);
      }
    pieces = pieces.filter((piece) => bodies.has(piece.body));
  }
  const key = (second: number) => Object.is(second, -0) ? "-0" : second;
  const last = new Map<number | string, number>();
  plan?.seconds.forEach((seconds, group) => {
    for (const second of seconds) last.set(key(second), group);
  });
  const known = new Map<number | string, IWayPose | null>();
  let probe: { second: number; pose: IWayPose | null } | undefined;
  return {
    findings,
    finish(group) {
      probe = undefined;
      for (const second of plan?.seconds[group] ?? [])
        if (last.get(key(second)) === group) known.delete(key(second));
    },
    at: (second) => {
      const id = key(second);
      if (!last.has(id)) {
        if (!probe || !Object.is(probe.second, second))
          probe = { second, pose: read(second) };
        return probe.pose;
      }
      let pose = known.get(id);
      if (pose === undefined) known.set(id, (pose = read(second)));
      return pose;
    },
  };

  function read(second: number): IWayPose | null {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side: "right",
    });
    if (!pose.success) {
      findings.push(...findingsOf(pose));
      return null;
    }
    const places: Float64Array = new Float64Array(size);
    for (let at: number = 6; at < size; at += 7) places[at] = 1;
    for (const one of pose.value.bodies)
      places.set(
        sweepFrames(staging.bodies[one.body]!.rig, one, null, false, false).frames,
        7 * first[one.body]!,
      );
    return { pose: pose.value, places };
  }
}

/** The way that a search leaves. */
interface IWayPoses {
  /** What stood against reading the movement. The list grows while seconds are asked. */
  readonly findings: readonly IPasses.IFinding[];

  /** Release the scheduled poses whose final consumer just finished. */
  readonly finish: (group: number) => void;

  /** Requested bodies and their holders, or `null` where the movement cannot be read. */
  readonly at: (second: number) => IWayPose | null;
}
