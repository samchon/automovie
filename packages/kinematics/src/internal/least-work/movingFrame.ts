import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { piecesFromStart } from "../frame-moving/piecesFromStart";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { landingLinks } from "../frame-reading/landingLinks";
import { readTracks } from "../frame-reading/readTracks";
import { trackKnots } from "../frame-reading/trackKnots";
import { holdingRelations } from "../statement-measuring/holdingRelations";
import type { IMovingPlace } from "./IMovingPlace";
import type { IPlaceState } from "./IPlaceState";
import { coordinatesOnWay } from "./coordinatesOnWay";
import { curveKnots } from "./curveKnots";
import { firstLaid } from "./firstLaid";
import { frameUnknowns } from "./frameUnknowns";
import { joinedRelations } from "./joinedRelations";
import { leafBodies } from "./leafBodies";
import { movementIndex } from "./movementIndex";
import { poseBody } from "./poseBody";
import { readsMass } from "./readsMass";

/**
 * Follow any frame through a movement that is laid already.
 *
 * It is read in the world with its velocity, by the service that says what a frame means.
 * What stays from another moment is read there, and what has a delay that long before. This
 * movement is the one of the bases, so a
 * frame that asks for the bases alone is the frame that it names. One of a movement without
 * some statements follows its own curves.
 */
export function movingFrame(
  ground: IGround,
  named: IAutoMovieResolvedFrame,
): IMovingPlace {
  const { staging, schedule, pieces, tracks } = ground;
  const frame: IAutoMovieResolvedFrame = withoutBases(named);
  const kept: AutoMovieKinematicsFrameReading.IKept[] | string = keepFrames(
    ground,
    frame,
  );
  if (typeof kept === "string") return { read: (): string => kept, knots: [] };

  const firstOf = firstLaid(pieces);
  const index = movementIndex(ground);
  const indexed = { ...ground, indexMovement: () => index };
  const late: readonly IDelayedPlace[] = innerFrames(frame, "delayed").map(
    (one) => ({ frame: one, way: movingFrame(indexed, one.of[0]!) }),
  );
  const mass: boolean = readsMass(frame);
  const wanted = new Map<number, Set<number>>();
  if (!mass) visit(frame);
  const required = new Map([...wanted].map(([body, links]) => [body, Int32Array.from(links)]));

  function visit(one: IAutoMovieResolvedFrame): void {
    if (one.type === "fixed" && one.body >= 0) add(one.body, one.link);
    if (one.type !== "derived" || one.rule.type === "held" ||
        one.rule.type === "delayed" || one.rule.type === "base") return;
    for (const [body, link] of landingLinks(one, staging.bodies)) add(body, link);
    for (const child of one.of) visit(child);
  }

  function add(body: number, link: number): void {
    let own = wanted.get(body);
    if (own === undefined) wanted.set(body, own = new Set());
    own.add(link);
  }
  // Only a mass asks who holds whom, so any other frame rests on the same links at every second.
  const bodies: ReadonlySet<number> = new Set(
    leafBodies(mass ? joinedRelations(staging) : [], frame),
  );
  // Only what lies between a root and the link of the frame moves it. A mass counts every joint of its bodies.
  const asked: ReadonlyMap<number, ReadonlySet<number>> = coordinatesOnWay(
    staging,
    pieces,
    frameUnknowns(staging, frame).filter(({ body }) => bodies.has(body)),
    mass ? bodies : undefined,
    index.holders,
  );
  return {
    knots: [
      ...pieces
        .filter(({ body }: IAutoMovieResolvedPieces): boolean => bodies.has(body) || asked.has(body))
        .flatMap((
          { body, place, attitude, coordinates, parted = [] }: IAutoMovieResolvedPieces,
        ): number[] => {
          const own: ReadonlySet<number> | undefined = asked.get(body);
          return [
            place, attitude, ...coordinates.filter((_, coordinate) => own?.has(coordinate) ?? true),
            ...parted.flatMap((one) => [one.place, one.attitude]),
          ].flatMap((curve): number[] => (curve === null ? [] : curveKnots(curve)));
        }),
      ...trackKnots(tracks, [frame]),
      ...late.flatMap(({ frame: { rule }, frame: one, way }) => {
        const wait: number = rule.type === "delayed" ? rule.seconds : 0;
        const { second } = delayedSecond(one, -Infinity, "right", -Infinity, firstOf);
        // A frame with no first body has no start to delay.
        const knots: number[] = second === -Infinity ? [] : [second + wait];
        for (const knot of way.knots)
          if (knot !== -Infinity && knot !== Infinity) knots.push(knot + wait);
        return knots;
      }),
    ],
    read: (
      second: number,
      side: AutoMovieCompilerSide,
    ): IPlaceState | string => {
      const before: AutoMovieKinematicsFrameReading.IKept[] = [];
      for (const { frame: one, way } of late) {
        const then = delayedSecond(one, second, side, -Infinity, firstOf);
        const there: IPlaceState | string = way.read(then.second, then.side);
        if (typeof there === "string") return there;
        before.push({ frame: one, at: there.at, ...(then.stands ? {} : { velocity: there.velocity }) });
      }
      const relations = mass ? holdingRelations(staging, schedule.seconds, second, side) : [];
      const links: AutoMovieKinematicsTreeSweep.ISweep[] = [];
      const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
      for (const body of mass ? leafBodies(relations, frame) : bodies) {
        if (body < 0 || links[body] !== undefined) continue;
        const pose: IAutoMovieResolvedPose.IBody | string = poseBody(staging, pieces, body, second, side, seen, asked, index);
        if (typeof pose === "string") return pose;
        const list = required.get(body);
        const swept = AutoMovieKinematicsTreeSweep.sweep({
          rig: staging.bodies[body]!.rig, pose,
          want: { velocities: true, mass, ...(list && { links: list }) },
        });
        if (!swept.success) return swept.errors[0]!.reason;
        links[body] = swept.value;
      }
      const placed = AutoMovieKinematicsFrameReading.place({
        bodies: staging.bodies, relations, loose: [], frames: [frame], links, bases: null, kept: [...kept, ...before, ...readTracks(tracks, [frame], second, side)],
        tolerance: staging.staging.tolerance.distance,
      });
      if (!placed.success) return placed.errors[0]!.reason;
      const { at, velocity }: AutoMovieKinematicsFrameReading.IPlaced = placed.value[0]!;
      return velocity === null ? "How fast the frame moves is not known." : { at, velocity };
    },
  };
}

/** The movement that is laid already. */
interface IGround {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;

  /** Curves of every body that the frame reads. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Where the frames of the movements without some statements are. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];
}

/** A frame with a delay, and the way of the frame that it names. */
interface IDelayedPlace {
  readonly frame: IAutoMovieResolvedFrameDerived;
  readonly way: IMovingPlace;
}

/** Name the frame that a base alone gives by itself. One of a movement without some statements stays. */
function withoutBases(frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame {
  if (frame.type !== "derived") return frame;
  if (frame.rule.type === "base")
    return frame.rule.without === undefined ? withoutBases(frame.of[0]!) : frame;
  return { ...frame, of: frame.of.map(withoutBases) };
}

/** Read each frame that stays where it was, at its own moment. */
function keepFrames(
  ground: IGround,
  frame: IAutoMovieResolvedFrame,
): AutoMovieKinematicsFrameReading.IKept[] | string {
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  for (const one of innerFrames(frame, "held")) {
    const second: number | undefined = ground.schedule.seconds[one.moment];
    if (second === undefined || second === Infinity)
      return "The frame stays where it was at a moment that never comes.";
    const from = piecesFromStart(
      ground.staging,
      ground.schedule.seconds,
      ground.pieces,
      second,
    );
    if (!from.success) return from.errors[0]!.reason;
    const before: IPlaceState | string = movingFrame({ ...ground, pieces: from.value }, one.of[0]!).read(
      second,
      "right",
    );
    if (typeof before === "string") return before;
    kept.push({ frame: one, at: before.at });
  }
  return kept;
}

/** Frames of one rule that are read at the second of a frame itself, so none inside of one that is read at another. */
function innerFrames(
  frame: IAutoMovieResolvedFrame,
  rule: "held" | "delayed",
): readonly IAutoMovieResolvedFrameDerived[] {
  if (frame.type !== "derived") return [];
  const { type } = frame.rule;
  if (type === "held" || type === "delayed")
    return type === rule ? [frame] : [];
  return frame.of.flatMap((one) => innerFrames(one, rule));
}
