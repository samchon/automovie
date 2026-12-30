import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPose,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameMotion } from "../frame-moving/frameMotion";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { framesBelow } from "../frame-owners/framesBelow";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { IMissingTurns } from "./IMissingTurns";

/** The same holder chains determine which poses to read and which turns they supply. */
export function turnFrames(
  timed: ITimed,
  statement: number,
  second: number,
  sections = rootSections(timed, true),
) {
  const [within, wanted] = timed.staging.statements[statement]!.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
  return {
    within,
    bearing: framesBelow(timed, within, second, sections),
    borne: framesBelow(timed, wanted, second, sections),
  };
}

/**
 * Count the whole turns that a goal states and a pose does not have.
 *
 * The coordinates that turn the wanted frame about the stated axis tell how far it has turned since
 * another pose. A whole turn of one of them leaves the pose as it is, so a pose alone never tells the
 * count. Every other coordinate, and a free root, turns by the shortest way.
 *
 * @param movement The movement, for frames that no single pose tells.
 * @param statement Number of the goal, which states turns.
 * @param second Its second.
 * @param from The pose from which the turns count.
 * @param pose The pose at the goal.
 */
export function missingTurns(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  statement: number,
  second: number,
  from: IAutoMovieResolvedPose,
  pose: IAutoMovieResolvedPose,
  { axis: stated, count }: IAutoMovieStagingAimFrame.ITurns,
  { within, bearing, borne } = turnFrames(timed, statement, second),
): IAutoMovieStagingResult<IMissingTurns> {
  const { passes, staging } = timed;
  const placed =
    within.type === "fixed"
      ? placeFramesIn({
          passes,
          staging,
          pose,
          frames: [within],
          relations: [],
        })
      : frameMotion(timed, pieces, [within], second, "left");
  if (!placed.success) return placed;
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    placed.value[0]!.at.rotation,
    stated,
  );
  const least: number = AutoMovieGeometryMath.cos(
    AutoMovieGeometryMath.radians(staging.staging.tolerance.angle),
  );

  const givers: IMissingTurns.IGiver[] = [];
  for (const body of new Set(
    [...bearing, ...borne].map((frame) => frame.body),
  )) {
    const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find(
      (one) => one.body === body,
    );
    if (own === undefined) continue;
    const { rig } = staging.bodies[body]!;
    // What bears both frames turns both and changes nothing between them, so the order is wanted less bearing.
    const frames: readonly IAutoMovieResolvedFrameFixed[] = [borne, bearing].flatMap(
      (all) => all.filter((frame) => frame.body === body),
    );
    const isWanted: boolean = borne.some((frame) => frame.body === body);
    const links: Int32Array = Int32Array.from(frames, ({ link }) => link);
    const swept: ReturnType<typeof passes.sweepTree> = passes.sweepTree({
      rig,
      pose: own,
      want: { links, derivatives: links },
    });
    if (!swept.success) return swept;
    const [turns, other] = swept.value.derivatives!;
    /** The axis in the world about which a coordinate turns a link, or 0 for one that does not. */
    const turnOf = (
      derivative: Float64Array,
      coordinate: number,
    ): IAutoMovieVector3 => {
      const columns: number = 6 + rig.coordinates.length;
      const [x, y, z] = [3, 4, 5].map(
        (row) => derivative[row * columns + 6 + coordinate]!,
      ) as [number, number, number];
      return { x, y, z };
    };
    for (const [coordinate, { motion }] of rig.coordinates.entries()) {
      if (motion !== "turn" && motion !== "twist") continue;
      const turning: IAutoMovieVector3 = other === undefined
        ? AutoMovieGeometryVector3.scale(
            turnOf(turns!, coordinate),
            isWanted ? 1 : -1,
          )
        : AutoMovieGeometryVector3.subtract(
            turnOf(turns!, coordinate),
            turnOf(other, coordinate),
          );
      const along: number = AutoMovieGeometryVector3.dot(turning, axis);
      if (along !== 0 && Math.abs(along) >= least)
        givers.push({ body, coordinate, sign: along > 0 ? 1 : -1 });
    }
  }
  const valueAt = (
    { bodies }: IAutoMovieResolvedPose,
    { body, coordinate }: IMissingTurns.IGiver,
  ): number | undefined =>
    bodies.find((one) => one.body === body)?.values[coordinate];
  const turned: number = givers.reduce((sum, giver) => {
    const now: number = valueAt(pose, giver)!;
    return sum + giver.sign * (now - (valueAt(from, giver) ?? now));
  }, 0);
  const missing: number = Math.round(
    (AutoMovieGeometryMath.wrapDegrees(turned) + 360 * count - turned) / 360,
  );
  return { success: true, value: { count: missing, axis, givers } };
}
