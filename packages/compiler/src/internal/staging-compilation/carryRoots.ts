import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { basesAt } from "./basesAt";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { carryMotion } from "./carryMotion";
import { chainCurves } from "./chainCurves";
import { cutCurve } from "./cutCurve";
import { cutPieces } from "./cutPieces";
import { fitMotion } from "./fitMotion";
import { fitRoot } from "./fitRoot";
import { holderLink } from "./holderLink";
import { invertMotion } from "./invertMotion";
import { isStanding } from "./isStanding";
import { keptDirections } from "./keptDirections";
import { ledSections } from "./ledSections";
import { locateStatement } from "./locateStatement";
import { moveCurve } from "./moveCurve";
import { nextSection } from "./nextSection";
import { placeLink } from "./placeLink";
import { placeStarts } from "./placeStarts";
import { readFrameCurves } from "./readFrameCurves";
import { readHold } from "./readHold";
import { readPose } from "./readPose";
import { relativeMotion } from "./relativeMotion";
import { relativeTo } from "./relativeTo";
import { restMotion } from "./restMotion";
import { rootOnWay } from "./rootOnWay";
import { rootSections } from "./rootSections";
import { sourcesOfSection } from "./sourcesOfSection";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { standLate } from "./standLate";
import { tellAt } from "./tellAt";

/** The axes of the world as a frame. */
const WORLD: IAutoMovieResolvedFrameFixed = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/**
 * Give the root of every body its curves over the time in which it exists.
 *
 * The sections are worked through in order of time, so a thing that is let go stays where
 * its holder has left it, and one that is taken up keeps what it had then. An entry ends
 * only where the holder changes, because its axes change there.
 *
 * It is asked again when joints have got other curves, because a held thing hangs on
 * them.
 *
 * Bodies that follow each other in a ring are drawn all the same. One of them goes beside the last
 * known place of the other, and that is told.
 *
 * A failure names the statement that should give the root its place, where there is one.
 *
 * @param laid One entry for each body over its whole time, whose root curves are those of
 *   its bases in the world or `null`.
 * @param led Times in which the root curves in `laid` count although no base states them.
 */
export function carryRoots(
  timed: ITimed,
  laid: readonly IAutoMovieResolvedPieces[],
  led: readonly IMovement.ILed[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging } = timed;
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  if (!starts.success) return starts;
  const done: IAutoMovieResolvedPieces[] = [];

  /** The bodies of a movement just before a second, and at the first one where they begin. */
  const poseBefore = (
    pieces: readonly IAutoMovieResolvedPieces[],
    second: number,
    bodies: readonly number[],
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side: "left",
    });
    if (!read.success) return read;
    const missing: readonly IAutoMovieResolvedPose.IBody[] = starts.value.bodies.filter(
      ({ body }) => bodies.includes(body) && !read.value.bodies.some((one) => one.body === body),
    );
    return {
      success: true,
      value: { bodies: [...read.value.bodies, ...missing] },
    };
  };

  const givers: readonly IRootSection[] = rootSections(timed, true);
  const open: IRootSection[] = divideSections(staging, ledSections(givers, led)).filter(
    ({ body }) => laid.some((one) => one.body === body),
  );
  while (open.length > 0) {
    const { index, section, late }: ReturnType<typeof nextSection> = nextSection(
      staging,
      open,
      done,
    );
    open.splice(index, 1);
    const { start, end } = section.interval;
    let known: readonly IAutoMovieResolvedPieces[] = done;
    if (late.length > 0) {
      passes.tell(tellLate(timed, section, late, [...done, ...open]), start);
      // What hangs on the body that asks says nothing of its own place, so it does not count either.
      const others: readonly IAutoMovieResolvedPieces[] = done.filter(
        (one) => !late.includes(one.body) || one.interval.end <= start,
      );
      const last: IAutoMovieStagingResult<IAutoMovieResolvedPose> = poseBefore(
        others,
        start,
        late,
      );
      if (!last.success) return last;
      known =
        [...others, ...standLate(staging, late, { start, end }, laid, last.value)];
    }
    const entry: IAutoMovieResolvedPieces = laid.find(
      (one) => one.body === section.body,
    )!;
    const root: IAutoMovieStagingResult<IRootCurves> = layRoot(
      timed,
      givers,
      section,
      entry,
      known,
      (second, bodies) => poseBefore(known, second, bodies),
    );
    if (!root.success) return blame(timed, section, root);
    done.push({
      ...cutPieces(entry, section.interval),
      holder: section.holder,
      place: root.value.place,
      attitude: root.value.attitude,
    });
  }
  return {
    success: true,
    value: staging.bodies.flatMap((_, body) => joinEntries(done, body, laid)),
  };
}

function layRoot(
  timed: ITimed,
  givers: readonly IRootSection[],
  { body, interval, holder, by }: IRootSection,
  entry: IAutoMovieResolvedPieces,
  done: readonly IAutoMovieResolvedPieces[],
  before: (
    second: number,
    bodies: readonly number[],
  ) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
): IAutoMovieStagingResult<IRootCurves> {
  const { passes, staging } = timed;
  const { id } = staging.bodies[body]!;
  const stand = (
    { position, rotation }: IAutoMovieRigidTransform,
  ): IRootCurves => ({
    place: standCurve("place", [position.x, position.y, position.z], interval),
    attitude: standCurve(
      "attitude",
      [rotation.x, rotation.y, rotation.z, rotation.w],
      interval,
    ),
  });
  const refuse = (
    reason: string,
    fix: string,
  ): IAutoMovieStagingResult<never> => ({
    success: false,
    value: null,
    errors: [
      stagingFinding({
        kind: "missing",
        segments: ["bodies", body],
        value: id,
        expected: "A root whose place is known at every second",
        reason,
        fix,
      }),
    ],
  });

  if (typeof by === "number") {
    const relation = staging.statements[by]!;
    const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
    for (const { moment } of timed.reads.statements[by]!.values) {
      const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = before(
        timed.schedule.seconds[moment]!,
        relation.frames.flatMap(bodiesOfFrame),
      );
      if (!pose.success) return pose;
      kept.push({ moment, pose: pose.value });
    }
    const had: IAutoMovieStagingResult<Float64Array | null> = keptDirections({
      passes,
      staging,
      reads: timed.reads,
      relation: by,
      kept,
    });
    if (!had.success) return had;
    const hold: ReturnType<typeof readHold> = readHold(
      staging,
      timed.schedule.seconds,
      by,
      had.value,
    );
    const [a, b] = relation.frames;
    if (hold === null || a?.type !== "fixed" || b?.type !== "fixed")
      return refuse(
        `The numbers at which ${id} is held are known at no second.`,
        "Hold it at numbers, or at keys whose moments come.",
      );
    const { prepareCompose, inverse } = AutoMovieGeometryRigidTransform;
    const isFirst: boolean = a.body === body &&
      (b.body !== body ||
      a.link >= b.link);
    const [bearer, { transform: own, link }] = isFirst
      ? [b.transform, a]
      : [a.transform, b];
    // No joint lies between the held link and the root, so this place never changes.
    const within: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeLink(
      {
        passes,
        staging,
        body,
        link,
        pose: {
          bodies: [
            {
              body,
              root: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              values: entry.still,
              velocity: null,
              rates: null,
            },
          ],
        },
      },
    );
    if (!within.success) return within;
    const beside: IAutoMovieRigidTransform = inverse(
      prepareCompose(within.value)(own),
    );
    if (hold.bends.length === 0) {
      const { at } = hold.at(interval.start, "right");
      return {
        success: true,
        value: stand(
          prepareCompose(prepareCompose(bearer)(isFirst ? inverse(at) : at))(
            beside,
          ),
        ),
      };
    }
    return fitMotion({
      interval,
      bends: hold.bends,
      read: (second, side) => {
        const held: IMoving = hold.at(second, side);
        const root: IMoving = carryMotion(
          carryMotion(restMotion(bearer), isFirst ? invertMotion(held) : held),
          restMotion(beside),
        );
        return {
          success: true,
          value: relativeMotion(restMotion(WORLD.transform), root),
        };
      },
      tolerance: staging.staging.tolerance,
      name: `The root of ${id}`,
      tell: tellAt(passes, ["bodies", body]),
    });
  }

  // Everything else is known in the world and is written in the axes of the holder.
  // A leader whose frame is rigid in no link is never a holder, and the world holds the body then.
  const link: { readonly body: number; readonly link: number } =
    (holder === -1 ? null : holderLink(staging, body, holder)) ??
      { body: -1, link: -1 };
  const around: IAutoMovieStagingResult<IAutoMovieResolvedPose> = before(
    interval.start,
    [body, ...(link.body === -1 ? [] : [link.body])],
  );
  if (!around.success) return around;
  const bearer: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeLink({
    passes,
    staging,
    pose: around.value,
    ...link,
  });
  if (!bearer.success) return bearer;

  if (by === "rest") {
    const own: IAutoMovieResolvedPose.IBody | undefined = around.value.bodies.find(
      (one) => one.body === body,
    );
    // A body that a wish places at its first second stands at the origin until its pose is
    // known. Whether one does is looked at when all poses are there.
    const root: IAutoMovieRigidTransform = own?.root ??
      { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    return { success: true, value: stand(relativeTo(bearer.value, root)) };
  }

  const bearing: IAutoMovieResolvedFrameFixed = {
    type: "fixed",
    ...link,
    site: -1,
    transform: WORLD.transform,
  };
  if (by === "base") {
    const { place, attitude } = entry;
    if (place === null || attitude === null)
      return refuse(`The base of ${id} gives no place of its root.`, "State the places of its root in the base.");
    if (link.link > 0 || !isStanding(staging, givers, link.body, interval))
      return fitRoot({
        timed,
        body,
        interval,
        holder: bearing,
        within: WORLD,
        own: (second, side) => readFrameCurves(place, attitude, second, side),
        bends: [...place.times, ...attitude.times],
        done,
      });
    const back: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      bearer.value,
    );
    const write = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
      moveCurve(
        interval.end > interval.start
          ? cutCurve(curve, interval.start, interval.end)
          : curve,
        back,
      );
    return {
      success: true,
      value: { place: write(place), attitude: write(attitude) },
    };
  }

  // Only a way of a frame that is rigid in the root leads a root. Every other one is met by solves.
  const own: IAutoMovieResolvedPose.IBody | undefined = around.value.bodies.find(
    (one) => one.body === body,
  );
  if (own === undefined && by.attitude === null)
    passes.tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: locateStatement(staging.staging.statements, staging.statements[by.way.statement]!.address),
        value: id,
        expected: "A way with an attitude, or a body with a start",
        reason: `Nothing says how ${id} is turned on its way. It is taken to be turned like what bears it.`,
        fix: "Give it a start, or state the attitude of the way.",
      }),
    );
  return rootOnWay({
    timed,
    sections: givers,
    body,
    interval,
    way: by,
    holder: bearing,
    bearer: bearer.value,
    turned: relativeTo(bearer.value, own?.root ?? bearer.value).rotation,
    done,
  });
}

/**
 * Say that a root goes beside something whose own place is not known.
 *
 * @param all The finished movement and the sections that are left.
 */
function tellLate(
  timed: ITimed,
  section: IRootSection,
  late: readonly number[],
  all: readonly Pick<IRootSection, "body" | "interval">[],
): IPasses.IFinding {
  const { bodies } = timed.staging;
  const { id } = bodies[section.body]!;
  const { start, end } = section.interval;
  const others: string = late.map((body) => bodies[body]!.id).join(" and ");
  const isRing: boolean = late.every((one) => {
    const own = all.filter(({ body }) => body === one);
    return own.some(({ interval }) => interval.start <= start) && own.some((
      { interval },
    ) => interval.end >= end);
  });
  return stagingFinding({
    kind: isRing ? "cycle" : "missing",
    segments: statedAt(timed, section),
    value: id,
    expected: "Bodies whose places follow from each other in one direction",
    reason: isRing
      ? `${id} moves on or beside ${others}, whose own place follows from that of ${id}. From ${start} s to ${end} s it goes beside the place at which ${others} was last.`
      : `${id} moves on or beside ${others}, which is not there from ${start} s to ${end} s. It goes beside the place at which ${others} was last.`,
    fix: `State the way of ${id} in the world, or let ${others} follow a way of its own.`,
  });
}

/** Lead what is wrong with a section to the statement that should give its root a place. */
function blame(
  timed: ITimed,
  section: IRootSection,
  failed: Extract<IAutoMovieStagingResult<IRootCurves>, { readonly success: false }>,
): Extract<IAutoMovieStagingResult<IRootCurves>, { readonly success: false }> {
  const here: readonly (string | number)[] = statedAt(timed, section);
  return {
    ...failed,
    errors: failed.errors.map((error) =>
      error.segments.length === 0 || error.segments[0] === "bodies"
        ? { ...error, segments: here }
        : error,
    ),
  };
}

/** Where the author states what gives a root its place, or the body when nothing does. */
function statedAt(
  { staging, schedule }: ITimed,
  { body, holder, by, interval: { start, end } }: IRootSection,
): readonly (string | number)[] {
  const base: number | undefined = basesAt(staging, schedule.seconds, (start + end) / 2).find(
    (number) => {
      const { statement, bodies } = staging.statements[number]!;
      return statement.type === "base" && statement.root !== undefined && bodies[0] === body;
    },
  );
  const statement: number = typeof by === "number"
    ? by
    : typeof by === "object"
      ? by.way.statement
      : ((by === "base" ? base : undefined) ?? holder);
  return statement === -1
    ? ["bodies", body]
    : locateStatement(
        staging.staging.statements,
        staging.statements[statement]!.address,
      );
}

/**
 * Divide what moves on or beside another body at the seconds at which that one is led in
 * another way, so everything that a section reads is finished before it.
 */
function divideSections(
  staging: ITimed["staging"],
  sections: readonly IRootSection[],
): IRootSection[] {
  const divided: IRootSection[] = [];
  for (const section of [...sections].sort((a, b) => a.depth - b.depth)) {
    const { interval } = section;
    const sources: readonly number[] = sourcesOfSection(staging, section);
    // In a ring a source may stand behind what reads it, so it is looked for among all of them.
    const starts: readonly number[] = [...sections, ...divided]
      .filter((one) => sources.includes(one.body))
      .map((one) => one.interval.start)
      .filter((second) => interval.start < second && second < interval.end);
    const borders: readonly number[] = Array.from(new Set([interval.start, ...starts])).sort(
      (a, b) => a - b,
    );
    divided.push(
      ...borders.map((start, index): IRootSection => ({ ...section, interval: { start, end: borders[index + 1] ?? interval.end } })),
    );
  }
  return divided.sort(
    (a, b) => a.interval.start - b.interval.start || a.depth - b.depth || a.body - b.body,
  );
}

/** The sections of one body, with neighbours in the same axes as one entry. */
function joinEntries(
  done: readonly IAutoMovieResolvedPieces[],
  body: number,
  laid: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const groups: IAutoMovieResolvedPieces[][] = [];
  for (const one of done.filter((entry) => entry.body === body)) {
    const last: IAutoMovieResolvedPieces[] | undefined = groups.at(-1);
    if (last !== undefined && last[0]!.holder === one.holder) last.push(one);
    else groups.push([one]);
  }
  return groups.map((group): IAutoMovieResolvedPieces => {
    const interval: IAutoMovieMotionInterval = {
      start: group[0]!.interval.start,
      end: group.at(-1)!.interval.end,
    };
    return {
      ...cutPieces(laid.find((entry) => entry.body === body)!, interval),
      holder: group[0]!.holder,
      place: chainCurves(group.map((one) => one.place!)),
      attitude: chainCurves(group.map((one) => one.attitude!)),
    };
  });
}
