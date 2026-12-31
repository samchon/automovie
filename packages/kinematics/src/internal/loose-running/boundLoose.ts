import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagedLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { ICurveStretch } from "../least-work/ICurveStretch";
import type { IFrameRates } from "../least-work/IFrameRates";
import { SHORTER } from "../least-work/SHORTER";
import { boundAim } from "../least-work/boundAim";
import { curveVariation } from "../least-work/curveVariation";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { shiftRates } from "../least-work/shiftRates";
import { standRates } from "../least-work/standRates";
import type { RateBound } from "../mass-movement/RateBound";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { linkChain } from "../motion-measuring/linkChain";
import type { IBoundChain } from "../staged-motion/IBoundChain";
import type { ILinkRates } from "../staged-motion/ILinkRates";
import type { ILooseTrack } from "../staged-motion/ILooseTrack";
import type { IPlayback } from "../staged-motion/IPlayback";
import { boundLinks } from "../staged-motion/boundLinks";
import { chainBodies } from "../staged-motion/chainBodies";
import { heldSpans } from "../staged-motion/heldSpans";
import { holdsAt } from "../staged-motion/holdsAt";
import { locateLooseStep } from "../staged-motion/locateLooseStep";
import { playMoment } from "../staged-motion/playMoment";
import { writeLoosePiece } from "../staged-motion/writeLoosePiece";
import type { ILooseFollowed } from "./ILooseFollowed";

const { length, scale } = AutoMovieGeometryVector3;

/**
 * Prepare to bound the frames on loose parts that `placeTracks` places, and list the seconds at which a curve
 * behind them has a knot.
 *
 * Between two stored states each point follows one cubic in the axes of a link. So does their weighted mean, and
 * the product rule carries it into the world. A cord turns its frame by the least turn from its direction at
 * rest to its direction now, as an aimed frame turns.
 *
 * The frame of a sheet or a volume has the attitude that fits the points around it best, and that can jump. A site
 * that slides along a cord changes its weights. Neither has a bound.
 *
 * @param tracks The followed sites of the playback.
 */
export function boundLoose(
  playback: IPlayback,
  tracks: readonly ILooseTrack[],
): Pick<ILooseFollowed, "bound" | "knots"> {
  const { motion } = playback;
  const recent: Parameters<typeof chainBodies>[2] = { short: new Map() };
  const known: Map<string, ReturnType<typeof stretchOf>> = new Map();
  const turns: Map<string, RateBound> = new Map();

  /** The links that carry a site and what its points do over a part, `null` where nothing bounds them. */
  function stretchOf(
    { body, blocks, sites, slide }: ILooseTrack,
    part: IAutoMovieMotionInterval,
  ): IStretch | "shorter" | null {
    const at: number = blocks.findIndex(({ block }) => holdsAt(block.interval, part.start, "right"));
    const site: ILooseTrack["sites"][number] | undefined = slide ? null : sites[at];
    if (!site) return null;
    const { block } = blocks[at]!;
    const step: number = locateLooseStep(block, part.start, "right");
    if (part.end > block.interval.end || locateLooseStep(block, part.end, "left") !== step) return "shorter";
    const spans: ReturnType<ReturnType<typeof heldSpans>> = heldSpans(motion, part)(body);
    const [span] = spans;
    // A joint that only follows others has no curve of its own, so its rates are not known here.
    if (spans.length !== 1 || !span || span.chain.some((one) => playback.wholes[one.body])) return null;
    const chain: readonly IBoundChain[] = chainBodies(motion, span, recent);
    const last: IBoundChain = chain.at(-1)!;
    const rows: readonly ILinkRates[] | null = boundLinks(
      [...chain.slice(0, -1), { ...last, links: [...linkChain(last.rig, Math.max(0, block.link))].reverse() }],
      part,
      true,
    );
    if (rows === null) return "shorter";
    return {
      site,
      root: rows[0]!,
      carrier: block.link < 0 ? standRates(0) : rows[block.link]!,
      link: block.link,
      pointsOf: (weights) => meanOf(block, site.points, weights, step, part),
    };
  }

  /** Bound the attitude of a site on a cord, whose direction meets another one as an aimed axis does. */
  const turnOf = (
    track: ILooseTrack,
    { site, root, carrier, link, pointsOf }: IStretch,
    { start, end }: IAutoMovieMotionInterval,
  ): RateBound => {
    const { rest, tangent } = site;
    if (tangent === null) return null;
    const direction: IAutoMovieVector3 = sumOf(rest, tangent);
    const reach: number = length(direction);
    const frames: Float64Array | undefined = playMoment(playback, start, "right", false).bodies.get(track.body)?.links.frames;
    if (reach === 0 || frames === undefined) return null;
    const along: ICurveStretch = pointsOf(tangent);
    const [x, y, z] = [0, 4, 8].map((offset) => along.coefficients[offset]!) as [number, number, number];
    const turned: IAutoMovieVector3 = link < 0
      ? { x, y, z }
      : AutoMovieGeometryQuaternion.rotateVector(quaternionAt(frames, 7 * link + 3), { x, y, z });
    const placed = (position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): IAutoMovieRigidTransform => ({ position, rotation });
    const attitude: IAutoMovieQuaternion = quaternionAt(frames, 3);
    // The shares of the direction are 0 together, so where the links are does not count.
    return boundAim(
      { axis: scale(direction, 1 / reach) },
      { place: new Float64Array(5), turn: root.turn },
      { place: multiplyVariation(carrier.turn, curveVariation(along)), turn: carrier.turn },
      { from: placed({ x: 0, y: 0, z: 0 }, attitude), toward: placed(turned, attitude) },
      end - start,
    );
  };

  return {
    knots: () => [...chainedBodies(motion, tracks)].flatMap((body) => {
      const { placements, coordinates, parted = [] } = motion.bodies[body]!;
      const curves: ReadonlySet<number> = new Set([
        ...placements.flatMap(({ place, attitude }) => [place, attitude]),
        ...coordinates,
        ...parted.flatMap(({ place, attitude }) => [place, attitude]),
      ]);
      return [
        ...placements.flatMap(({ interval: { start, end } }) => [start, end]),
        // Both ends of two passes that meet are listed, because their seconds can round apart.
        ...[...curves].flatMap((curve) =>
          curve < 0 ? [] : listCurveKnots(motion.curves[curve]!, motion.interval.start, motion.interval.end)),
      ];
    }),
    bound: (frame, kind, start, end) => {
      const track: ILooseTrack | undefined = tracks.find(({ frames }) => frames.some((one) => one === frame));
      if (track === undefined || frame.type !== "loose") return null;
      const part: IAutoMovieMotionInterval = { start, end };
      const key: string = `${tracks.indexOf(track)}/${start}/${end}`;
      let stretch = known.get(key);
      if (stretch === undefined) known.set(key, stretch = stretchOf(track, part));
      if (stretch === null) return null;
      if (stretch === "shorter") return SHORTER;
      const arm: number = length(frame.transform.position);
      const { carrier, pointsOf, site } = stretch;
      const origin: Float64Array = shiftRates(carrier, curveVariation(pointsOf(site.weights))).place;
      if (kind === "place" && arm === 0) return origin;
      let turn: RateBound | undefined = turns.get(key);
      if (turn === undefined) turns.set(key, turn = turnOf(track, stretch, part));
      if (turn === null) return null;
      if (turn === "shorter") return SHORTER;
      return kind === "attitude"
        ? turn.turn
        : shiftRates({ place: origin, turn: turn.turn }, Float64Array.of(arm, 0, 0, 0, 0)).place;
    },
  };
}

/** What bounds a site over a part. */
interface IStretch {
  readonly site: NonNullable<ILooseTrack["sites"][number]>;

  /** The root of its body. */
  readonly root: IFrameRates;

  /** The link in whose axes the points are stored, or the world. */
  readonly carrier: IFrameRates;

  /** Number of that link, or -1 for the world. */
  readonly link: number;

  /** The cubic that the sum of the points by some shares follows in these axes. */
  readonly pointsOf: (weights: Float64Array) => ICurveStretch;
}

/** The bodies of some sites and whatever carries them. */
function chainedBodies(motion: IPlayback["motion"], tracks: readonly ILooseTrack[]): ReadonlySet<number> {
  const bodies: Set<number> = new Set(tracks.map(({ body }) => body));
  // A set is read on while it grows, so the holder of a holder is found as well.
  for (const body of bodies)
    for (const placement of motion.bodies[body]!.placements)
      if (placement.type === "held") bodies.add(placement.body);
  return bodies;
}

/** Sum the cubics of some points by their shares, from the begin of a part on. */
function meanOf(
  block: IAutoMovieStagedLoose,
  points: Int32Array,
  weights: Float64Array,
  step: number,
  { start, end }: IAutoMovieMotionInterval,
): ICurveStretch {
  const sum: Float64Array = new Float64Array(12);
  const piece: Float64Array = new Float64Array(12);
  for (const [index, point] of points.entries()) {
    const weight: number = weights[index]!;
    if (weight === 0) continue;
    writeLoosePiece(block, step, point, piece);
    for (let at: number = 0; at < sum.length; ++at) sum[at]! += weight * piece[at]!;
  }
  const coefficients: Float64Array = new Float64Array(12);
  const from: number = start - (block.interval.start + step * block.step);
  for (let offset: number = 0; offset < sum.length; offset += 4)
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(coefficients, offset, sum, offset, from);
  return { coefficients, seconds: end - start };
}

/** Sum some places by their shares. */
function sumOf(places: Float64Array, weights: Float64Array): IAutoMovieVector3 {
  const sum: [number, number, number] = [0, 0, 0];
  for (const [index, weight] of weights.entries())
    for (let axis: number = 0; axis < 3; ++axis) sum[axis]! += weight * places[3 * index + axis]!;
  return { x: sum[0], y: sum[1], z: sum[2] };
}
