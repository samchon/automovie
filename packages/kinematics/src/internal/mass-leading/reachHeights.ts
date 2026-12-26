import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { bendsOf } from "../frame-owners/bendsOf";
import { movesLink } from "../frame-owners/movesLink";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massAt } from "./massAt";
import { supportAnchor } from "./supportAnchor";

/**
 * Bound the height of a common mass by what the joints between the root and each contact can
 * span, or answer `null` when nothing bounds it.
 *
 * No pose brings the root further from a contact than its chain is long. The mass lies above
 * the root as in the movement so far. Where that or a contact moves, the bounds are the widest
 * of the phase, so they forbid no height that is right at one of its seconds.
 *
 * A support that follows through its own joints contributes the reach of those joints
 * from its root. Its current tip is only one of the possible places of contact.
 *
 * The bounds always leave a height, since the pose from which they are read has one. Contacts
 * that no pose serves together are told where that pose is solved.
 *
 * @param up Unit direction against the weight.
 */
export function reachHeights(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed, phases }: Pick<IMassGroup, "body" | "isLed" | "phases">,
  { bodies, contacts, interval }: IMassGroup.IPhase,
  up: IAutoMovieVector3,
): IAutoMovieStagingResult<readonly [number, number] | null> {
  const { passes, staging } = timed;
  if (!isLed) return { success: true, value: null };
  type Support = NonNullable<ReturnType<typeof supportAnchor>["value"]>;
  const supports: { readonly support: Support; readonly relation: number }[] = [];
  for (const { at: { relation } } of contacts) {
    const support = supportAnchor(timed, pieces, body, relation, phases[0]!.interval.start);
    if (!support.success) return support;
    if (support.value) supports.push({ support: support.value, relation });
  }
  if (supports.length === 0) return { success: true, value: null };
  const seconds: readonly number[] = secondsWithin(
    interval,
    bendsOf(staging, pieces, [...bodies, ...supports.flatMap(({ support }) => bodiesOfFrame(support.anchor))]),
  );
  const root = {
    link: 0,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  let [least, most]: [number, number] = [-Infinity, Infinity];
  for (const { support, relation } of supports) {
    let open: boolean = false;
    const reach = reachToRoot(support.own);
    if (!reach.success) return reach;
    let span: number = reach.value.most;
    let base: Support = support;
    const { anchor } = support;
    if (anchor.type === "fixed" && anchor.body >= 0) {
      const bearer = staging.bodies[anchor.body]!;
      const may = timed.reads.statements[relation]!.may.find((one) => one.body === anchor.body);
      if (may?.coordinates.some((one) => movesLink(bearer.rig, one, anchor.link))) {
        // A free base gives no fixed endpoint for this chain. Nor can we
        // project an open displacement through an as yet unknown rotation.
        if ((!bearer.fixed && may.root) || support.separation === null) continue;
        const other = reachToRoot(anchor);
        if (!other.success) return other;
        span += other.value.most + support.separation;
        base = {
          ...support,
          frames: [{ ...anchor, ...root, site: -1 }],
          read: ([placed]) => ({
            position: placed!.at.position,
            velocity: placed!.velocity.linear,
            holds: () => true,
          }),
        };
      }
    }
    const height: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "scalar",
      seconds,
      read: (second, side) => readHeight(base, second, side, () => { open = true; }),
      tolerance: staging.staging.tolerance.distance,
      name: "The height of a mass over its contact",
      tell: passes.tell,
    });
    if (!height.success) return height;
    if (open) continue;
    const { times, coefficients } = height.value;
    let [low, high]: [number, number] = [Infinity, -Infinity];
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * piece,
        0,
        times[piece + 1]! - times[piece]!,
      );
      low = Math.min(low, range.least);
      high = Math.max(high, range.greatest);
    }
    least = Math.max(least, low - span);
    most = Math.min(most, high + span);
  }
  return { success: true, value: most < Infinity ? [least, most] : null };

  function reachToRoot(
    frame: IAutoMovieResolvedFrameFixed,
  ): IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> {
    const { rig } = staging.bodies[frame.body]!;
    return passes.boundReach({
      rig,
      from: { link: frame.link, transform: frame.transform },
      to: root,
      free: null,
      values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
    });
  }

  /** The height that the mass has when the root lies as high as a frame. */
  function readHeight(
    support: Support,
    second: number,
    side: AutoMovieCompilerSide,
    markOpen: () => void,
  ): ReturnType<Parameters<typeof fitCurve>[0]["read"]> {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodies,
    );
    if (!mass.success) return mass;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      support.frames,
      second,
      side,
    );
    if (!placed.success) return placed;
    const { root, velocity }: IAutoMovieResolvedPose.IBody = pose.value.bodies.find(
      (one) => one.body === body,
    )!;
    const anchor = support.read(placed.value);
    if (!anchor.holds(up)) markOpen();
    const sum = (
      centre: IAutoMovieVector3,
      own: IAutoMovieVector3,
      contact: IAutoMovieVector3,
    ): number =>
      AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.add(
          AutoMovieGeometryVector3.subtract(centre, own),
          contact,
        ),
        up,
      );
    return {
      success: true,
      value: {
        values: Float64Array.of(
          sum(mass.value.centre, root.position, anchor.position),
        ),
        rates: Float64Array.of(
          sum(mass.value.velocity, velocity!.linear, anchor.velocity),
        ),
      },
    };
  }
}
