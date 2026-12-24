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

import type { IFlightAsked } from "./IFlightAsked";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { findingsOf } from "./findingsOf";
import { influencedBody } from "./influencedBody";
import { joinLaws } from "./joinLaws";
import { linkFrame } from "./linkFrame";
import { placeFinding } from "./placeFinding";
import { readLaws } from "./readLaws";
import { stagingFinding } from "./stagingFinding";
import { trackFrames } from "./trackFrames";

/**
 * Prepare the influences on a body whose flight has no time yet, or answer `null` when there are
 * none.
 *
 * They act on the body with the attitude of its root and its origin at the centre of what flies, so the
 * time of the flight is that of this centre and no turning has to be known. What it carries flies along as
 * if its links were links of the body. They are read up to the end of the body, because the flight may last
 * longer than it does now. What it carries stays where it is there when it ends before.
 *
 * A frame that lies beside or between what flies is read in the flight as it is found. Any other one that
 * follows what flies is read in the movement as it is known now. All of such a push reaches the centre however
 * its links lie, as long as they all fly and its axes do not fly with them. What else has such a frame is
 * right once the flight is the known movement.
 *
 * @param root The state from which it leaves.
 * @param centre The centre of mass of all that flies, metres in the world.
 * @param carried Bodies that it carries.
 * @param repeats Whether it is asked again with the movement to which the answer leads.
 * @param tell Takes the findings.
 */
export function forcesOnFlight(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly flight: IFlightAsked;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly centre: IAutoMovieVector3;
  readonly carried: readonly number[];
  readonly repeats: boolean;
  readonly tell: IPasses["tell"];
}): IReader | null {
  const { timed, pieces, flight: { body, interval: { start } }, root, centre, carried, repeats, tell } = props;
  const { staging, schedule: { seconds } } = timed;
  const interval: IAutoMovieMotionInterval = {
    start,
    end: seconds[staging.bodies[body]!.to]!,
  };
  const group: readonly number[] = [body, ...carried];
  const guessed: Set<number> = new Set();
  const laws: ReturnType<typeof readLaws> = readLaws({
    timed,
    pieces,
    bodies: group,
    owns: () => true,
    finds: () => true,
    interval,
    tell,
    guess: (statement) => {
      guessed.add(statement);
    },
  });
  if (laws.length === 0) return null;
  if (!repeats)
    for (
      const statement of
      new Set(laws.flatMap((law) => (guessed.has(law.statement) ? [law.statement] : [])))
    ) {
      const { statement: influence, frames: [at, axes] } = staging.statements[statement]!;
      const isPush: boolean = influence.type === "influence" &&
        (influence.law.type === "force" ||
        influence.law.type === "impulse");
      if (
        isPush &&
        bodiesOfFrame(at!).every((one) => group.includes(one)) &&
        !bodiesOfFrame(axes!).some((
        one,
      ) => group.includes(one))
      )
        continue;
      tell(placeFinding(staging, statement, stagingFinding({
        kind: "uncalculated",
        segments: ["law"],
        value: staging.bodies[body]!.id,
        expected: "An influence that follows the flight that it changes",
        reason: `The rule of one of its frames follows what flies. How ${staging.bodies[body]!.id} leaves at ${start} s is found with the place of this frame in its first way, and not with that in the flight that follows from it.`,
        fix: "Name a link, a site or a frame between some of these, or state the speed with which the body leaves.",
      })));
    }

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
  const links: AutoMoviePhysicsInfluencePreparing.ILink[] = [];
  for (const one of group) {
    const { id, rig, to } = staging.bodies[one]!;
    const moves: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
      timed,
      pieces,
      interval: { start, end: Math.min(interval.end, seconds[to]!) },
      tell,
      frames: rig.links.map((_, link) => linkFrame(one, link)),
      within: base,
      name: `A link of ${id}`,
    });
    if (!moves.success) {
      moves.errors.forEach((finding) => tell(finding));
      return null;
    }
    links.push(...influencedBody(one, rig, moves.value).links);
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
