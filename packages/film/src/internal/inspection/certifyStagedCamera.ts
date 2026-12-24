import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerVerdict,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMotionInterval,
  IAutoMovieStagedBound,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionBounding } from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { ICameraSample } from "../camera/ICameraSample";
import type { IFeatureTravel } from "../camera/IFeatureTravel";
import type { preparePlacementWay } from "../camera/preparePlacementWay";
import type { ICameraLinks } from "../staged/ICameraLinks";
import type { IStagedFeature } from "../staged/IStagedFeature";
import { placeCameraLinks } from "../staged/placeCameraLinks";
import { stagedPieces } from "../staged/stagedPieces";

/**
 * Check that nothing enters the ball of a camera at any instant of an interval.
 *
 * The camera is one more moving link with a ball for its solid. The interval is
 * cut wherever the camera or a body can jump. Over each piece the ways of both
 * bound how far their distance can change between two instants, so nothing is
 * called clear because it was only looked at. Both sides of a jump are poses of
 * the pieces that meet there.
 *
 * @returns One verdict for each obstacle and each link with a solid in each
 *   piece. A body whose volume stays outside the ball of a resting camera has one
 *   verdict for the whole piece.
 */
export function certifyStagedCamera(input: {
  readonly motion: IAutoMovieStagedMotion;
  readonly links: ICameraLinks;
  readonly tolerance: IAutoMovieTolerance;
  /** What stands still and is no body of the staging. */
  readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
  readonly interval: IAutoMovieMotionInterval;
  /** Whether the pose at the last second itself is seen. */
  readonly terminal: boolean;
  readonly features: ReadonlyMap<object, IStagedFeature>;
  readonly sample: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagedSample | null;
  readonly camera: (sample: ICameraSample) => IAutoMovieVector3 | null;
  /** The bound of its way, or null for a camera that rests. */
  readonly course: ReturnType<typeof preparePlacementWay>;
}): readonly { readonly id: string; readonly domain: IAutoMovieMotionInterval; readonly verdict: IAutoMovieCompilerVerdict }[] {
  const { motion, links, tolerance, obstacles, interval, terminal, features, sample: read, camera, course } = input;
  const { start, end } = interval;
  const { reach, slack, first, solids } = links;
  const verdicts: ReturnType<typeof certifyStagedCamera>[number][] = [];
  function undecided(reason: string): IAutoMovieCompilerVerdict {
    return { type: "undecided", representation: "proxy", reason };
  }

  const lives: readonly (readonly IAutoMovieMotionInterval[])[] =
    motion.bodies.map((_, body) => stagedPieces(motion, body, interval));
  const cuts: number[] = [...new Set([
    start, end, ...lives.flatMap((pieces) => pieces.flatMap((piece) => [piece.start, piece.end])), ...course?.times ?? [],
  ])].filter((second): boolean => second >= start && second <= end).sort((
    a,
    b,
  ): number => a - b);
  for (let i: number = 1; i < cuts.length; ++i) certify(cuts[i - 1]!, cuts[i]!);
  if (terminal || start === end) certify(end, end);
  return verdicts;

  /** Judge a piece without a jump, or one instant. */
  function certify(from: number, to: number): void {
    const domain: IAutoMovieMotionInterval = { start: from, end: to };
    /** Whether the camera had no place at an instant that was asked for. */
    let lost: boolean = false;
    function sampleAt(second: number): IAutoMovieStagedSample | null {
      return read(second, from < to && second === to ? "left" : "right");
    }
    function placeOf(sample: IAutoMovieStagedSample): IAutoMovieVector3 | null {
      return camera({
        filmSecond: sample.second,
        side: sample.side,
        staged: sample,
        features,
      });
    }
    const opening: IAutoMovieStagedSample | null = sampleAt(from);
    const eye: IAutoMovieVector3 | null = opening && placeOf(opening);
    if (!opening || !eye) {
      verdicts.push({
        id: motion.staging,
        domain,
        verdict: undecided("The camera has no place."),
      });
      return;
    }
    const present: readonly number[] = motion.bodies.flatMap(
      (_, body): number[] =>
        (from === to
          ? opening.bodies[body]!.type === "present"
          : lives[body]!.some(
              (piece): boolean => piece.start <= from && piece.end >= to,
            ))
          ? [body]
          : [],
    );
    /** Bounds by the number of the link in the proof, or of the body when links are not asked. Empty where none is known. */
    function boundsOf(
      lo: number,
      hi: number,
      each: boolean,
    ): ReadonlyMap<number, IAutoMovieStagedBound> {
      const bounds: ReturnType<typeof AutoMovieKinematicsMotionBounding.bound> | null = present.length
        ? AutoMovieKinematicsMotionBounding.bound({
            motion,
            interval: { start: lo, end: hi },
            bodies: Int32Array.from(present),
            links: each,
          })
        : null;
      return new Map((bounds?.success ? bounds.value : []).filter((
        { link },
      ): boolean => each === (link !== -1))
        .map((bound): [number, IAutoMovieStagedBound] => [each ? first[bound.body]! + bound.link : bound.body, bound]));
    }
    /** Metres that the camera travels between two instants of the piece. */
    function wayOf(
      lo: number,
      hi: number,
      bounds: ReadonlyMap<number, IAutoMovieStagedBound>,
    ): number {
      if (!course) return 0;
      const middle: IAutoMovieStagedSample | null = sampleAt(
        lo + (hi - lo) / 2,
      );
      if (!middle) return Infinity;
      return course.way(
        lo,
        hi,
        {
          filmSecond: middle.second,
          side: middle.side,
          staged: middle,
          features,
        },
        (key): IFeatureTravel => {
          const { body, link, local }: IStagedFeature = features.get(key)!;
          const bound: IAutoMovieStagedBound | undefined = bounds.get(
            first[body]! + link,
          );
          if (!bound)
            return { part: `${body}/${link}`, way: Infinity, turn: Infinity };
          const turn: number = Math.PI / 180 * bound.turn * (hi - lo);
          return {
            part: `${body}/${link}`,
            turn,
            way: bound.speed * (hi - lo) + turn * AutoMovieGeometryVector3.length(local.position),
          };
        },
      );
    }

    const reached: Set<number> = new Set(present);
    if (!course && from < to)
      for (const { body, least, most } of boundsOf(from, to, false).values()) {
        if ((["x", "y", "z"] as const).every((axis): boolean =>
          eye[axis] + reach >= least[axis] && eye[axis] - reach <= most[axis])) continue;
        reached.delete(body);
        verdicts.push({
          id: motion.bodies[body]!.id,
          domain,
          verdict: { type: "proof", representation: "proxy" },
        });
      }
    /** Where the place of the camera stands among the places of all links. */
    const at: number = 7 * links.camera;
    const pairs: { readonly id: string; readonly pair: AutoMoviePhysicsClearanceProof.IPair | AutoMoviePhysicsClearanceProof.IMeasured }[] = [];
    for (const shape of obstacles) {
      if (AutoMoviePhysicsClearance.point(eye, shape) === null) {
        verdicts.push({
          id: shape.id,
          domain,
          verdict: undecided("The obstacle has no distance."),
        });
        continue;
      }
      pairs.push({ id: shape.id, pair: {
        type: "measured", a: links.camera, b: links.world, gap: 0,
        ballA: { centre: { x: 0, y: 0, z: 0 }, radius: reach },
        // The world never moves, so the size of what is read in it counts for nothing.
        ballB: { centre: { x: 0, y: 0, z: 0 }, radius: 0 },
        read: (places): number =>
          AutoMoviePhysicsClearance.point({ x: places[at]!, y: places[at + 1]!, z: places[at + 2]! }, shape)! - reach,
      } });
    }
    for (const { body, id, link } of solids)
      if (reached.has(body))
        pairs.push({ id, pair: { type: "apart", a: links.camera, b: link, gap: 0 } });
    if (!pairs.length) return;

    const answers: ReturnType<typeof AutoMoviePhysicsClearanceProof.prove> = AutoMoviePhysicsClearanceProof.prove({
      bodies: links.bodies, pairs: pairs.map(({ pair }) => pair), domain: [{ from, to }],
      slack, resolution: Float64Array.of(tolerance.time), until: "whole", most: MOST_POSES,
      place: ([second], out): void => {
        const sample: IAutoMovieStagedSample | null = sampleAt(second!);
        const position: IAutoMovieVector3 | null = sample && placeOf(sample);
        lost ||= position === null;
        placeCameraLinks(links, position ?? { x: 0, y: 0, z: 0 }, sample?.bodies ?? [], out);
      },
      vary: ([lo], [hi], out): void => {
        const [begin, finish]: readonly [number, number] = [lo!, hi!];
        const bounds: ReadonlyMap<number, IAutoMovieStagedBound> = boundsOf(begin, finish, true);
        out.fill(0);
        out[3 * links.camera] = wayOf(begin, finish, bounds);
        // The speed covers every point of the solids, so their turns are in it.
        for (const { body, link } of solids)
          if (reached.has(body))
            out[3 * link] = (bounds.get(link)?.speed ?? Infinity) * (finish - begin);
      },
    });
    const failure: string | null = lost
      ? "The camera has no place at an instant of this interval."
      : answers.success
        ? null
        : answers.errors[0]!.reason;
    for (const [i, { id }] of pairs.entries())
      verdicts.push({ id, domain, verdict: failure === null ? verdictOf(answers.value![i]!) : undecided(failure) });
  }
  function verdictOf(
    { type, spans, reason }: AutoMoviePhysicsClearanceProof.IAnswer,
  ): IAutoMovieCompilerVerdict {
    if (type === "clear") return { type: "proof", representation: "proxy" };
    const breach: AutoMoviePhysicsClearanceProof.IWorst | null | undefined = spans.find(
      ({ worst }): boolean => worst !== null,
    )?.worst;
    return breach
      ? {
          type: "violation",
          representation: "proxy",
          witness: { filmTime: breach.at[0]! },
        }
      : undecided(reason ?? "The distance is not decided within the tolerance.");
  }
}

/** Poses that a proof may place before it gives up. */
const MOST_POSES: number = 100_000;
