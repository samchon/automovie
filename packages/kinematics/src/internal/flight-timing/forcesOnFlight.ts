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
import { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { findingsOf } from "../finding-placing/findingsOf";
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
 * Prepare the influences on a body whose flight has no time yet, or answer `null` when there are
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
 * @param tell Takes the findings.
 */
export function forcesOnFlight(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly flight: IFlightAsked;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly centre: IAutoMovieVector3;
  readonly carried: readonly number[];
  readonly tell: IPasses["tell"];
}): IReader | null {
  const { timed, pieces, flight: { body, interval: { start } }, root, centre, carried, tell } = props;
  const { staging, schedule: { seconds } } = timed;
  const interval: IAutoMovieMotionInterval = {
    start,
    end: seconds[staging.bodies[body]!.to]!,
  };
  const group: readonly number[] = [body, ...carried];
  const laws: ReturnType<typeof readLaws> = readLaws({
    timed,
    pieces,
    bodies: group,
    owns: () => true,
    finds: (part) => group.includes(part.body),
    interval,
    tells: true,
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
      ...influencedBody(one, rig, massesOfLinks(staging, pieces, one, start), linkMoves).links,
    );
  }
  const prepared: IAutoMovieStagingResult<IReader, IReader> = AutoMoviePhysicsInfluencePreparing.prepare(
    {
      body: { body, links },
      laws: joinLaws(
        laws,
        group.map((one) => ({
          body: one,
          links: staging.bodies[one]!.rig.links.length,
        })),
      ),
      gravity: staging.staging.gravity,
      interval,
      tolerance: staging.staging.tolerance.distance,
    },
  );
  for (const finding of findingsOf(prepared))
    tell({ ...finding, segments: ["bodies", body] });
  return prepared.value;
}

type IReader = AutoMoviePhysicsInfluencePreparing.IReader;
