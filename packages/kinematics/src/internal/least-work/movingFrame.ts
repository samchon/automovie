import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { cutAtPartings } from "../frame-moving/cutAtPartings";
import { piecesFromStart } from "../frame-moving/piecesFromStart";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { landingLinks } from "../frame-reading/landingLinks";
import { readTracks } from "../frame-reading/readTracks";
import { trackKnots } from "../frame-reading/trackKnots";
import type { RateBound } from "../mass-movement/RateBound";
import { spanOf } from "../staged-motion/spanOf";
import { prepareRelations } from "../statement-measuring/prepareRelations";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { ILandingSolid } from "./ILandingSolid";
import type { IMovingPlace } from "./IMovingPlace";
import type { IPlaceState } from "./IPlaceState";
import { boundFrame } from "./boundFrame";
import { coordinatesOnWay } from "./coordinatesOnWay";
import { curveKnots } from "./curveKnots";
import { firstLaid } from "./firstLaid";
import { frameUnknowns } from "./frameUnknowns";
import { indexPiecesByBody } from "./indexPiecesByBody";
import { joinedRelations } from "./joinedRelations";
import { leafBodies } from "./leafBodies";
import { listLandingSolids } from "./listLandingSolids";
import { movementIndex } from "./movementIndex";
import { poseBody } from "./poseBody";
import { prepareMassGroups } from "./prepareMassGroups";
import { readsMass } from "./readsMass";
import { standRates } from "./standRates";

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
  given: IGround,
  named: IAutoMovieResolvedFrame,
): IMovingPlace {
  const { staging, schedule, pieces, tracks, weigh = prepareWeights() } = given;
  // What is kept or delayed is another way, and it weighs the same rigs.
  const ground: IGround = { ...given, weigh };
  const frame: IAutoMovieResolvedFrame = withoutBases(named);
  const kept: AutoMovieKinematicsFrameReading.IKept[] | string = keepFrames(
    ground,
    frame,
  );
  if (typeof kept === "string")
    return { read: (): string => kept, knots: [], rates: (): null => null };

  let first: ReturnType<typeof firstLaid> | undefined;
  const firstOf = (body: number): number => (first ??= firstLaid(pieces))(body);
  const index = movementIndex(ground);
  const indexed = { ...ground, indexMovement: () => index };
  const late: readonly IDelayedPlace[] = innerFrames(frame, "delayed").map(
    (one) => ({ frame: one, way: movingFrame(indexed, one.of[0]!) }),
  );
  const mass: boolean = readsMass(frame);
  // Only a mass asks who holds whom.
  const relationsAt: ReturnType<typeof prepareRelations> = mass
    ? prepareRelations(staging, schedule.seconds)
    : () => [];
  let groups: ReturnType<typeof prepareMassGroups> | undefined;
  /** The frames that a rule reads at the begin of a part, each by itself. */
  const parts: Map<IAutoMovieResolvedFrame, IMovingPlace> = new Map();
  /** The solids that the line of each projected frame can meet. */
  const landings: Map<IAutoMovieResolvedFrame, readonly ILandingSolid[] | null> = new Map();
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
  // Any other frame rests on the same links at every second.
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
  let bounded: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> | undefined;
  /** The curves of each body for a bound, whose chain counts a link as off all along the entry that names it. */
  function boundedPieces(): ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> {
    if (bounded === undefined) {
      const cut: readonly IAutoMovieResolvedPieces[] = cutAtPartings(pieces);
      bounded = cut === pieces ? index.byBody : indexPiecesByBody(cut);
    }
    return bounded;
  }
  /** Bound a frame with a delay on its own clock, where a knot of its way comes back to the last bit. */
  function boundLate(one: IAutoMovieResolvedFrameDerived, { start, end }: IAutoMovieMotionInterval): RateBound {
    const way: IMovingPlace | undefined = late.find((delayed) => delayed.frame === one)?.way;
    if (way === undefined || one.rule.type !== "delayed") return null;
    const { seconds } = one.rule;
    const first = delayedSecond(one, start, "right", -Infinity, firstOf);
    const last = delayedSecond(one, end, "left", -Infinity, firstOf);
    if (first.stands && last.stands) {
      const there: IPlaceState | string = way.read(first.second, first.side);
      return typeof there === "string"
        ? null
        : standRates(AutoMovieGeometryVector3.length(there.at.position));
    }
    const back = (second: number, then: number): number =>
      way.knots.find((knot) => knot + seconds === second) ?? then;
    const from: number = first.stands ? first.second : back(start, first.second);
    const to: number = back(end, last.second);
    return from < to && !way.knots.some((knot) => knot > from && knot < to)
      ? way.rates(from, to)
      : null;
  }

  return {
    rates: (start: number, end: number): RateBound =>
      boundFrame(
        {
          staging,
          placement: (body, second) =>
            boundedPieces().get(body)?.filter(
              ({ interval }) => interval.start <= second && second <= interval.end,
            ).at(-1),
          heldAt: (one) => kept.find((held) => held.frame === one)?.at,
          late: boundLate,
          tracks,
          weigh,
          groupOf: (own, part) => {
            groups ??= prepareMassGroups(staging, schedule.seconds, relationsAt);
            return groups(own, part);
          },
          landing: (one) => {
            let solids: readonly ILandingSolid[] | null | undefined = landings.get(one);
            if (solids === undefined) {
              solids = listLandingSolids(staging, one.bodies);
              landings.set(one, solids);
            }
            return solids;
          },
          placeAt: (one, second) => {
            const known: IMovingPlace = parts.get(one) ?? movingFrame(indexed, one);
            parts.set(one, known);
            return known.read(second, "right");
          },
        },
        frame,
        { start, end },
      ),
    knots: [
      ...Array.from(new Set([...bodies, ...asked.keys()]))
        .flatMap((body) => index.byBody.get(body) ?? [])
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
      // A mass jumps where a body is taken up or let go.
      ...(mass ? staging.statements : []).flatMap(({ statement, from, to, cuts }): number[] => {
        const span = statement.type === "relation" ? spanOf(schedule, from, to, cuts) : null;
        return span === null ? [] : [span.start, span.end];
      }),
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
      const relations = relationsAt(second, side);
      const links: AutoMovieKinematicsTreeSweep.ISweep[] = [];
      const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
      for (const body of mass ? leafBodies(relations, frame) : bodies) {
        if (body < 0 || links[body] !== undefined) continue;
        const pose: IAutoMovieResolvedPose.IBody | string = poseBody(staging, pieces, body, second, side, seen, asked, index);
        if (typeof pose === "string") return pose;
        const list = required.get(body);
        const { rig } = staging.bodies[body]!;
        const swept = AutoMovieKinematicsTreeSweep.sweep({
          rig, pose,
          want: { velocities: true, mass, ...(list && { links: list }) },
          ...(mass && { masses: weigh(rig).masses }),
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

  /** Shared only while the list of laid pieces stays the same. */
  readonly indexMovement?: () => ReturnType<typeof movementIndex>;

  /** Where the frames of the movements without some statements are. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** Weighs the links of each rig for whoever asks beside this frame. */
  readonly weigh?: ReturnType<typeof prepareWeights>;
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
