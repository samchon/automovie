import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { trackFrames } from "../frame-moving/trackFrames";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { massesOfLinks } from "../mass-leading/massesOfLinks";
import { influencedBody } from "../outside-influence/influencedBody";
import { joinLaws } from "../outside-influence/joinLaws";
import { readLaws } from "../outside-influence/readLaws";
import { usedLinksOfLaws } from "../outside-influence/usedLinksOfLaws";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IFlightAsked } from "./IFlightAsked";

/**
 * Write the influences on a body whose flight has no time yet, or answer `null` when there are
 * none.
 *
 * They act on the body with the attitude of its root and its origin at the centre of what flies, so the
 * time of the flight is that of this centre and no turning has to be known. What it carries flies along as
 * if its links were links of the body. They are read up to the end of the body, because the flight may last
 * longer than it does now. What it carries stays where it is there when it ends before.
 *
 * A frame that what flies places is read by its rule in the flight as it is found.
 *
 * @param root The state from which it leaves.
 * @param centre The centre of mass of all that flies, metres in the world.
 * @param carried Bodies that it carries.
 * @param doubt Takes what a flight under these influences finds later: the number of a statement, and where its
 *   frames name no single one.
 * @param tell Takes what is found now.
 */
export function influencesOnFlight(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly flight: IFlightAsked;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly centre: IAutoMovieVector3;
  readonly carried: readonly number[];
  readonly end?: number;
  readonly turns?: boolean;
  readonly mass?: number;
  readonly doubt: (statement: number, finding: IPasses.IFinding) => void;
  readonly tell: IPasses["tell"];
}): AutoMoviePhysicsInfluencePreparing.IProps | null {
  const { timed, pieces, flight: { body, interval: { start } }, root, centre, carried, end, turns = true, mass, doubt, tell } = props;
  const { staging, schedule: { seconds } } = timed;
  const interval: IAutoMovieMotionInterval = {
    start,
    end: end ?? seconds[staging.bodies[body]!.to]!,
  };
  const group: readonly number[] = [body, ...carried];
  const laws: ReturnType<typeof readLaws> = readLaws({
    timed,
    pieces,
    bodies: group,
    owns: () => true,
    finds: (part) => group.includes(part.body),
    interval,
    doubt,
    tell,
  });
  if (laws.length === 0) return null;

  const base: IAutoMovieResolvedFrameFixed = {
    ...linkFrame(body, 0),
    transform: {
      position: AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(root.rotation),
        AutoMovieGeometryVector3.subtract(centre, root.position),
      ),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const usedLinks: ReadonlyMap<number, readonly number[]> = usedLinksOfLaws(
    laws,
    staging.bodies,
    group,
  );
  const links: AutoMoviePhysicsInfluencePreparing.ILink[] = [];
  for (const one of group) {
    const { id, rig, to } = staging.bodies[one]!;
    const needed: readonly number[] | undefined = usedLinks.get(one);
    const linkMoves: (IRootCurves | null)[] = new Array<IRootCurves | null>(rig.links.length).fill(null);
    if (needed !== undefined && needed.length > 0) {
      const moves: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
        timed,
        pieces,
        interval: { start, end: Math.min(interval.end, seconds[to]!) },
        tell,
        frames: needed.map((link) => linkFrame(one, link)),
        within: base,
        name: `A link of ${id}`,
      });
      moves.warnings?.forEach((finding) => tell(finding));
      if (!moves.success) {
        moves.errors.forEach((finding) => tell(finding));
        return null;
      }
      for (let i: number = 0; i < needed.length; ++i)
        linkMoves[needed[i]!] = moves.value[i]!;
    }
    links.push(
      ...influencedBody(one, rig, massesOfLinks(staging, pieces, one, start, timed.passes.weighRig?.(rig).masses), linkMoves).links,
    );
  }
  const joined: readonly AutoMoviePhysicsInfluencePreparing.ILaw[] = joinLaws(
    laws,
    group.map((one) => ({
      body: one,
      links: staging.bodies[one]!.rig.links.length,
    })),
  );
  const preparedLaws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[] =
    !turns && mass !== undefined && mass > 0
      ? reduceTranslationalForces(joined, body, mass)
      : joined;
  return {
    body: { body, links },
    laws: preparedLaws,
    gravity: staging.staging.gravity,
    interval,
    tolerance: staging.staging.tolerance.distance,
  };
}

/**
 * When a flight solves only centre-of-mass translation and every active law is independent of the
 * flying body's attitude, rewrite each constant-share external-frame force as its exact equivalent
 * uniform acceleration field so torque about an offset point does not trigger rotational step drift.
 */
function reduceTranslationalForces(
  laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[],
  body: number,
  mass: number,
): readonly AutoMoviePhysicsInfluencePreparing.ILaw[] {
  const shares: (number | null)[] = new Array<number | null>(laws.length).fill(null);
  let hasForce: boolean = false;
  for (let i: number = 0; i < laws.length; ++i) {
    const law = laws[i]!;
    if (law.type === "field") {
      if (law.in.type !== "moves") return laws;
      continue;
    }
    if (law.type !== "force" || law.in.type !== "moves") return laws;
    const share: number | null = constantShare(law.at, body);
    if (share === null) return laws;
    shares[i] = share;
    hasForce = true;
  }
  if (!hasForce) return laws;
  return laws.map((law, i): AutoMoviePhysicsInfluencePreparing.ILaw => {
    const share: number | null = shares[i]!;
    if (law.type !== "force" || share === null) return law;
    return {
      type: "field",
      statement: law.statement,
      during: law.during,
      size: law.size,
      on: [body],
      in: law.in,
      even: AutoMovieGeometryVector3.scale(law.force, share / mass),
      central: 0,
    };
  });
}

/** Constant weight share of `frame` borne by `body`, or `null` if it may vary or carry rule doubts. */
function constantShare(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  body: number,
): number | null {
  if (frame.type === "moves" || frame.type === "told") return 0;
  if (frame.type === "points") return null;
  if (frame.type === "link") return frame.body === body ? 1 : 0;
  if (frame.rule !== undefined && frame.rule.type !== "mass") return null;
  let total: number = 0;
  for (const member of frame.members)
    if (member.weight > 0) total += member.weight;
  if (total <= 0) return 0;
  let share: number = 0;
  for (const member of frame.members) {
    if (member.weight <= 0) continue;
    const own: number | null = constantShare(member.frame, body);
    if (own === null) return null;
    share += own * (member.weight / total);
  }
  return share;
}
