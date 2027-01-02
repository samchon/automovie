import { AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { holdOf } from "../contact-resting/holdOf";
import { holdsPlace } from "../contact-resting/holdsPlace";
import { readHold } from "../contact-resting/readHold";
import type { IFittedBefore } from "../curve-writing/IFittedBefore";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { boundFrameCurves } from "../curve-writing/boundFrameCurves";
import { boundRow } from "../curve-writing/boundRow";
import { chainCurves } from "../curve-writing/chainCurves";
import { cutCurve } from "../curve-writing/cutCurve";
import { findCurveChange } from "../curve-writing/findCurveChange";
import { fitMotion } from "../curve-writing/fitMotion";
import { moveCurve } from "../curve-writing/moveCurve";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { standCurve } from "../curve-writing/standCurve";
import { locateStatement } from "../finding-placing/locateStatement";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { frameMotion } from "../frame-moving/frameMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import { isStanding } from "../frame-moving/isStanding";
import { keptDirections } from "../frame-moving/keptDirections";
import { placeLink } from "../frame-moving/placeLink";
import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { restMotion } from "../frame-moving/restMotion";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { delaysOfFrame } from "../frame-owners/delaysOfFrame";
import { heldReadsOfFrame } from "../frame-owners/heldReadsOfFrame";
import { holderLink } from "../frame-owners/holderLink";
import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { shiftRates } from "../least-work/shiftRates";
import { standRates } from "../least-work/standRates";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { nextSection } from "../leg-solving/nextSection";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { RateBound } from "../mass-movement/RateBound";
import type { IPieceChange } from "../piece-joining/IPieceChange";
import { cutPieces } from "../piece-joining/cutPieces";
import { findPieceChanges } from "../piece-joining/findPieceChanges";
import { isMovedOtherwise } from "../piece-joining/isMovedOtherwise";
import { standLate } from "../piece-joining/standLate";
import { linkFrame } from "../staging-reporting/linkFrame";
import { rigidFrameLink } from "../way-playing/rigidFrameLink";
import type { ILaidRoot } from "./ILaidRoot";
import type { IRootSection } from "./IRootSection";
import { basesAt } from "./basesAt";
import { derivedBearer } from "./derivedBearer";
import { fitRoot } from "./fitRoot";
import { isSameSection } from "./isSameSection";
import { ledSections } from "./ledSections";
import { rootOnWay } from "./rootOnWay";
import { rootSections } from "./rootSections";
import { sourcesOfSection } from "./sourcesOfSection";

/**
 * Give the root of every body its curves over the time in which it exists.
 *
 * The sections are worked through in order of time, so a thing that is let go stays where
 * its holder has left it, and one that is taken up keeps what it had then. An entry ends
 * only where the holder changes, because its axes change there.
 *
 * It is asked again when joints have got other curves, because a held thing hangs on
 * them. A section keeps its answer while everything that it reads moves as before in its time,
 * and what was told of it is told again. One that is fitted is fitted anew only in the times in
 * which something moves otherwise.
 *
 * Bodies that follow each other in a ring are drawn all the same. One of them goes beside the last
 * known place of the other, and that is told.
 *
 * A failure names the statement that should give the root its place, where there is one.
 *
 * @param laid One entry for each body over its whole time, whose root curves are those of
 *   its bases in the world or `null`.
 * @param led Times in which the root curves in `laid` count although no base states them.
 * @param before What was made last with the same staging and times. Absent, nothing.
 */
export function carryRoots(
  timed: ITimed,
  laid: readonly IAutoMovieResolvedPieces[],
  led: readonly IMovement.ILed[],
  before?: IMadeMovement.ICarried,
  resumed?: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<IMadeMovement.ICarried> {
  const { passes, staging, demand } = timed;
  const givers: readonly IRootSection[] = rootSections(timed, true);
  const allSections: readonly IRootSection[] = ledSections(givers, led);
  const laidByBody: ReadonlyMap<number, IAutoMovieResolvedPieces> = new Map(
    laid.map((one) => [one.body, one]),
  );
  const neededRoots: ReadonlySet<number> | null = demand === undefined
    ? null
    : demandedRootBodies(timed, allSections, laidByBody);
  const open: IRootSection[] = divideSections(
    staging,
    timed.schedule.seconds,
    allSections.filter(
      ({ body }) =>
        laidByBody.has(body) && (neededRoots === null || neededRoots.has(body)),
    ),
  );
  const done: IAutoMovieResolvedPieces[] = [];
  /** The entries of `done` by body, gathered as they are laid. */
  const doneByBody: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  const found: IMadeMovement.ISection[] = [];
  if (open.length === 0) {
    return {
      success: true,
      value: {
        given: laid,
        sections: found,
        pieces: staging.bodies.flatMap((_, body) => {
          const entry = laidByBody.get(body);
          if (entry === undefined) return [];
          return inactiveEntries(entry, givers);
        }),
      },
    };
  }
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  if (!starts.success) return starts;
  const changes: Map<number, IPieceChange[]> = before === undefined
    ? new Map()
    : findPieceChanges(
        neededRoots === null
          ? before.given
          : before.given.filter(({ body }) => neededRoots.has(body)),
        neededRoots === null
          ? laid
          : laid.filter(({ body }) => neededRoots.has(body)),
      );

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

  const beforeByBody: Map<number, IMadeMovement.ISection[]> | undefined =
    before === undefined ? undefined : new Map();
  const beforePiecesByBody: Map<number, IAutoMovieResolvedPieces[]> | undefined =
    before === undefined ? undefined : new Map();
  if (before !== undefined) {
    for (let i: number = 0; i < before.sections.length; ++i) {
      const one = before.sections[i]!;
      let list = beforeByBody!.get(one.section.body);
      if (list === undefined) {
        list = [];
        beforeByBody!.set(one.section.body, list);
      }
      list.push(one);
    }
    for (let i: number = 0; i < before.pieces.length; ++i) {
      const one = before.pieces[i]!;
      let list = beforePiecesByBody!.get(one.body);
      if (list === undefined) {
        list = [];
        beforePiecesByBody!.set(one.body, list);
      }
      list.push(one);
    }
  }
  const resumedByBody: Map<number, IAutoMovieResolvedPieces[]> | undefined =
    resumed === undefined ? undefined : new Map();
  if (resumed !== undefined) {
    for (let i: number = 0; i < resumed.length; ++i) {
      const one = resumed[i]!;
      let list = resumedByBody!.get(one.body);
      if (list === undefined) {
        list = [];
        resumedByBody!.set(one.body, list);
      }
      list.push(one);
    }
  }
  const resumedSecond: number = timed.begin === 0
    ? -Infinity
    : timed.schedule.seconds[timed.begin]!;

  while (open.length > 0) {
    const { index, section, late }: ReturnType<typeof nextSection> = nextSection(
      staging,
      open,
      done,
      timed.schedule.seconds,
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
    const entry: IAutoMovieResolvedPieces = laidByBody.get(section.body)!;
    const old: IMadeMovement.ISection | undefined = beforeByBody
      ?.get(section.body)
      ?.find((one) => isSameSection(one.section, section));
    const asked: ReturnType<typeof listReads> = old === undefined || late.length > 0
      ? []
      : listReads(timed, section);
    const isMoved = (one: Parameters<typeof isMovedOtherwise>[3]): boolean =>
      isMovedOtherwise(staging, changes, doneByBody, one);
    const isKept: boolean =
      old !== undefined &&
        !old.resumed &&
        late.length === 0 &&
        !asked.some(isMoved);
    const keptPiece: IAutoMovieResolvedPieces | undefined =
      resumedByBody !== undefined && end <= resumedSecond
        ? resumedByBody.get(section.body)?.find(
            (one) =>
              one.holder === section.holder &&
              one.place !== null &&
              one.attitude !== null &&
              one.interval.start <= start &&
              end <= one.interval.end,
          )
        : undefined;
    /**
     * What was fitted before holds in each time in which nothing that it follows moves otherwise. A fit tells
     * nothing of the times that it takes over, so one with an open time or a finding is made anew.
     */
    const fitted: IFittedBefore<IRootCurves> | undefined =
      old?.root.seconds !== undefined && old.root.open === undefined && late.length === 0 && old.told.length === 0 &&
      !asked.some((one) => one.wait === undefined && isMoved(one))
        ? {
            seconds: old.root.seconds,
            curves: old.root,
            isSame: (from, to) =>
              !asked.some((one) => one.wait !== undefined && isMoved({ ...one, interval: { start: from - one.wait, end: to }, inside: true })),
          }
        : undefined;
    let root: ILaidRoot;
    let told: IMadeMovement.ISection["told"];
    let isResumedSection: boolean = false;
    if (keptPiece !== undefined) {
      root = {
        place: cutCurve(keptPiece.place!, start, end),
        attitude: cutCurve(keptPiece.attitude!, start, end),
      };
      told = [];
      isResumedSection = true;
    } else if (isKept) {
      ({ root, told } = old!);
      told.forEach((one) => passes.tell(...one));
    } else {
      const heard: Parameters<IPasses["tell"]>[] = [];
      const answer: IAutoMovieStagingResult<ILaidRoot> = layRoot(
        {
          ...timed,
          passes: {
            ...passes,
            tell: (...one) => {
              heard.push(one);
              passes.tell(...one);
            },
          },
        },
        givers,
        section,
        entry,
        known,
        (second, bodies) => poseBefore(known, second, bodies),
        fitted,
      );
      if (!answer.success) return blame(timed, section, answer);
      root = answer.value;
      told = heard;
    }
    // A restored root can differ from the one fitted on the preceding pass.
    // Its followers and the joined body pieces must see the same change.
    if (before !== undefined && root !== old?.root)
      changes.set(section.body, [
        ...(changes.get(section.body) ?? []),
        ...compareRoots(old?.root ?? null, root, section.interval),
      ]);
    found.push({ section, root, told, resumed: isResumedSection });
    const made: IAutoMovieResolvedPieces = {
      ...cutPieces(entry, section.interval),
      holder: section.holder,
      place: root.place,
      attitude: root.attitude,
    };
    done.push(made);
    const own: IAutoMovieResolvedPieces[] | undefined = doneByBody.get(section.body);
    if (own === undefined) doneByBody.set(section.body, [made]);
    else own.push(made);
  }
  return {
    success: true,
    value: {
      given: laid,
      sections: found,
      pieces: staging.bodies.flatMap((_, body) => {
        if (neededRoots !== null && !neededRoots.has(body)) {
          const entry = laidByBody.get(body);
          return entry === undefined ? [] : inactiveEntries(entry, givers);
        }
        return beforePiecesByBody !== undefined && !(changes.get(body)?.length ?? 0)
          ? (beforePiecesByBody.get(body) ?? [])
          : joinEntries(done, body, laid);
      }),
    },
  };
}

/**
 * What a section reads of each body, and when.
 *
 * What it follows second by second names in `wait` how much earlier it reads it. What it reads
 * without that counts for the whole section.
 */
function listReads(
  { staging, schedule, reads }: ITimed,
  section: IRootSection,
): readonly (Parameters<typeof isMovedOtherwise>[3] & { readonly wait?: number })[] {
  const { body, holder, by, in: axes, interval } = section;
  if (axes === "bearer") return [{ body, interval, root: true, wait: 0 }];
  const begin: IAutoMovieMotionInterval = {
    start: interval.start,
    end: interval.start,
  };
  if (typeof by === "number") {
    const frame = derivedBearer(staging, body, by, schedule.seconds, interval.start);
    const wait = frame ? Math.max(...delaysOfFrame(frame)) : 0;
    const kept = reads.statements[by]!.values.flatMap(({ moment }) => {
      const second: number = schedule.seconds[moment]!;
      return staging.statements[by]!.frames.flatMap(bodiesOfFrame).map(
        (one) => ({
          body: one,
          interval: { start: second, end: second },
          root: false,
        }),
      );
    });
    const ownHeld = staging.statements[by]!.frames
      .slice(0, 2)
      .flatMap((one) =>
        one !== frame
          ? heldReadsOfFrame(one, schedule.seconds, interval.start).map(({ body: other, second }) => ({
              body: other, interval: { start: second, end: second }, root: false,
            }))
          : [],
      );
    return [
      ...kept,
      ...ownHeld,
      ...(frame ? heldReadsOfFrame(frame, schedule.seconds, interval.start).map(({ body, second }) => ({
        body, interval: { start: second, end: second }, root: false,
      })) : []),
      ...sourcesOfSection(staging, section, schedule.seconds).map((source) => ({
        body: source,
        interval: { start: interval.start - wait, end: interval.end },
        root: false,
        wait,
      })),
    ];
  }
  const bearer: number =
    holder === -1 ? -1 : (holderLink(staging, body, holder)?.body ?? -1);
  /** A way in a frame with a delay reads its leader before the section as well. */
  const wait: number =
    typeof by === "object" ? Math.max(...delaysOfFrame(by.way.in)) : 0;
  return [
    by === "base" ? { body, interval, root: true, wait: 0 } : { body, interval: begin, root: true },
    ...(bearer === -1 ? [] : [{ body: bearer, interval: begin, root: false }]),
    ...sourcesOfSection(staging, section, schedule.seconds).map((one) => ({
      body: one,
      interval: { start: interval.start - wait, end: interval.end },
      root: false,
      wait,
    })),
    ...(typeof by === "object"
      ? [
          ...heldReadsOfFrame(by.way.in, schedule.seconds, interval.start),
          ...heldReadsOfFrame(by.way.frame, schedule.seconds, interval.start),
        ].map(({ body: other, second }) => ({
          body: other,
          interval: { start: second, end: second },
          root: false,
        }))
      : []),
  ];
}

/** When a root moves otherwise in its section than before. */
function compareRoots(
  before: IRootCurves | null,
  after: IRootCurves,
  interval: IAutoMovieMotionInterval,
): readonly IPieceChange[] {
  if (before === null) return [{ interval, root: true }];
  return (["place", "attitude"] as const).flatMap((name) => {
    const change: IAutoMovieMotionInterval | null = findCurveChange(
      before[name],
      after[name],
      interval,
    );
    return change === null ? [] : [{ interval: change, root: true }];
  });
}

/** Start a pinned frame at rest within its turn bounds, in the bearing link's axes. */
function initialGrip(
  staging: ITimed["staging"],
  body: number,
  relation: number,
): IAutoMovieRigidTransform | null {
  if (!holdsPlace(staging, body, relation)) return null;
  const { frames } = staging.statements[relation]!;
  if (frames[0]?.type !== "fixed" || frames[1]?.type !== "fixed") return null;
  const hold = holdOf(staging, relation);
  const values = new Float64Array(6);
  for (const [index, name] of (["x", "y", "z", "turnX", "turnY", "turnZ"] as const).entries()) {
    const direction = hold[name];
    if (!direction || direction.type === "open") continue;
    if (direction.type === "held" && typeof direction.value === "number")
      values[index] = direction.value;
    else if (direction.type === "bounded") {
      const { least = -Infinity, most = Infinity } = direction;
      if (typeof least !== "number" || typeof most !== "number" || least > most)
        return null;
      values[index] = Math.min(most, Math.max(least, 0));
    } else return null;
  }
  return frameFromDirections(values);
}

function layRoot(
  timed: ITimed,
  givers: readonly IRootSection[],
  { body, interval, holder, by, in: axes }: IRootSection,
  entry: IAutoMovieResolvedPieces,
  done: readonly IAutoMovieResolvedPieces[],
  before: (
    second: number,
    bodies: readonly number[],
  ) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
  fitted: IFittedBefore<IRootCurves> | undefined,
): IAutoMovieStagingResult<ILaidRoot> {
  const { passes, staging } = timed;
  const fittedBefore: { readonly before?: IFittedBefore<IRootCurves> } = fitted === undefined
    ? {}
    : { before: fitted };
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

  // A partial hold gives a body without a start an initial placement.
  // It remains a rest section, so the solve can still use the free turns.
  const initial = by === "rest" && holder >= 0 &&
    staging.bodies[body]!.start === null &&
    interval.start === timed.schedule.seconds[staging.bodies[body]!.from]
    ? initialGrip(staging, body, holder)
    : null;
  if (typeof by === "number" || initial !== null) {
    const number = typeof by === "number" ? by : holder;
    const relation = staging.statements[number]!;
    const kept: AutoMovieKinematicsPoseSolve.IKept[] = [];
    const measured = new Set<number>();
    for (const { moment, of } of timed.reads.statements[number]!.values) {
      if (of.type !== "direction" || measured.has(moment)) continue;
      measured.add(moment);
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
      relation: number,
      kept,
      place: ({ moment, pose }, frames) =>
        frameMotion(timed, done, frames, timed.schedule.seconds[moment]!, "left", undefined, pose),
    });
    if (!had.success) return had;
    const hold: ReturnType<typeof readHold> = initial === null ? readHold(
      staging,
      timed.schedule.seconds,
      number,
      had.value,
    ) : {
      bends: [],
      at: () => restMotion(initial),
      rates: () => standRates(AutoMovieGeometryVector3.length(initial.position)),
    };
    const [a, b] = relation.frames;
    const linkA = a ? rigidFrameLink(a, timed.schedule.seconds, interval.start) : null;
    const linkB = b ? rigidFrameLink(b, timed.schedule.seconds, interval.start) : null;
    const isFirst = linkA?.body === body &&
      (linkB?.body !== body || linkA.link >= linkB.link);
    const ownLink = isFirst ? linkA : linkB;
    const ownFrame = isFirst ? a : b;
    const source = isFirst ? b : a;
    if (hold === null || ownLink === null || ownLink.body !== body || ownFrame === undefined ||
        (source?.type !== "fixed" && source?.type !== "derived"))
      return refuse(
        `The numbers at which ${id} is held are known at no second.`,
        "Hold it at numbers, or at keys whose moments come.",
      );
    const ownResolved: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveOwnTransform(
      timed,
      done,
      interval.start,
      ownFrame,
    );
    if (!ownResolved.success) return ownResolved;
    const { prepareCompose, inverse } = AutoMovieGeometryRigidTransform;
    const own: IAutoMovieRigidTransform = ownResolved.value;
    const { link } = ownLink;
    const bearer = source.type === "fixed" ? source.transform : WORLD_FRAME.transform;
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
    const local = (held: IMoving): IMoving =>
      carryMotion(
        carryMotion(restMotion(bearer), isFirst ? invertMotion(held) : held),
        restMotion(beside),
      );
    /** Bound `local` over a part without a bend of the hold. */
    const localRates = (part: IAutoMovieMotionInterval): RateBound => {
      const held: IFrameRates | "shorter" = hold.rates(part);
      if (held === "shorter") return held;
      const { length } = AutoMovieGeometryVector3;
      const place: Float64Array = isFirst ? multiplyVariation(held.turn, held.place) : held.place;
      return shiftRates(
        { place: shiftRates(standRates(length(bearer.position)), place).place, turn: held.turn },
        Float64Array.of(length(beside.position), 0, 0, 0, 0),
      );
    };
    if (holder === -1 && (source.type === "derived" || source.body !== -1))
      return fitRoot({
        timed,
        body,
        interval,
        holder: WORLD_FRAME,
        within: source.type === "derived" ? source : linkFrame(source.body, source.link),
        own: (second, side, _, frame) => carryMotion(frame, local(hold.at(second, side))),
        stated: localRates,
        bends: hold.bends,
        done,
        ...fittedBefore,
      });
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
    // The least time of a piece can be too long for the bound of a fast hold.
    const unproved: IAutoMovieMotionInterval[] = [];
    const written: IAutoMovieStagingResult<IRootCurves> = fitMotion({
      interval,
      bends: [...hold.bends, ...requestedInstants(passes)],
      bound: boundRow(localRates),
      open: (one) => void unproved.push(one),
      read: (second, side) => {
        const root: IMoving = local(hold.at(second, side));
        return {
          success: true,
          value: relativeMotion(restMotion(WORLD_FRAME.transform), root),
        };
      },
      tolerance: staging.staging.tolerance,
      name: `The root of ${id}`,
      tell: tellAt(passes, ["bodies", body]),
    });
    return written.success && unproved[0] !== undefined
      ? { ...written, value: { ...written.value, open: unproved[0] } }
      : written;
  }

  const cut = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
    interval.end > interval.start
      ? cutCurve(curve, interval.start, interval.end)
      : curve;
  if (axes === "bearer" && entry.place !== null && entry.attitude !== null)
    return { success: true, value: { place: cut(entry.place), attitude: cut(entry.attitude) } };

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

  const bearing: IAutoMovieResolvedFrameFixed = linkFrame(link.body, link.link);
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
        within: WORLD_FRAME,
        own: (second, side) => readFrameCurves(place, attitude, second, side),
        stated: (part) => boundFrameCurves(place, attitude, part),
        bends: [...place.times, ...attitude.times],
        done,
        ...fittedBefore,
      });
    const back: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      bearer.value,
    );
    const write = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve => moveCurve(
      cut(curve),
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
    ...fittedBefore,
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
  seconds: Float64Array,
  sections: readonly IRootSection[],
): IRootSection[] {
  const divided: IRootSection[] = [];
  for (const section of [...sections].sort((a, b) => a.depth - b.depth)) {
    const { interval } = section;
    const sources: readonly number[] = sourcesOfSection(
      staging,
      section,
      seconds,
    );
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

/**
 * Bodies whose roots must be carried under `timed.demand`: every body with `unknown.root`
 * plus the transitive closure of holders, frame sources and held reads on their sections.
 */
function demandedRootBodies(
  timed: ITimed,
  sections: readonly IRootSection[],
  laidByBody: ReadonlyMap<number, IAutoMovieResolvedPieces>,
): ReadonlySet<number> {
  const { staging, schedule, demand } = timed;
  const byBody: Map<number, IRootSection[]> = new Map();
  for (let i: number = 0; i < sections.length; ++i) {
    const section: IRootSection = sections[i]!;
    let list: IRootSection[] | undefined = byBody.get(section.body);
    if (list === undefined) {
      list = [];
      byBody.set(section.body, list);
    }
    list.push(section);
  }
  const needed: Set<number> = new Set();
  const stack: number[] = [];
  const add = (body: number): void => {
    if (body < 0 || needed.has(body) || !laidByBody.has(body)) return;
    needed.add(body);
    stack.push(body);
  };
  for (const { unknown } of demand!.unknowns)
    if (unknown.root) add(unknown.body);
  while (stack.length > 0) {
    const body: number = stack.pop()!;
    const own: readonly IRootSection[] | undefined = byBody.get(body);
    if (own === undefined) continue;
    for (let i: number = 0; i < own.length; ++i) {
      const section: IRootSection = own[i]!;
      for (const source of sourcesOfSection(staging, section, schedule.seconds))
        add(source);
      if (section.holder !== -1) {
        const bearer: number = holderLink(staging, body, section.holder)?.body ?? -1;
        add(bearer);
      }
      if (typeof section.by === "number") {
        for (const frame of staging.statements[section.by]!.frames)
          for (const source of bodiesOfFrame(frame)) add(source);
      } else if (typeof section.by === "object") {
        for (const { body: source } of heldReadsOfFrame(
          section.by.way.in,
          schedule.seconds,
          section.interval.start,
        ))
          add(source);
        for (const { body: source } of heldReadsOfFrame(
          section.by.way.frame,
          schedule.seconds,
          section.interval.start,
        ))
          add(source);
      }
    }
  }
  return needed;
}

/**
 * Standing root placeholders for a body whose root is undemanded, grouped by consecutive
 * holder spans so motion writing stays valid while lazy coordinate/still getters stay unread.
 */
function inactiveEntries(
  entry: IAutoMovieResolvedPieces,
  givers: readonly IRootSection[],
): readonly IAutoMovieResolvedPieces[] {
  const runs: { holder: number; start: number; end: number }[] = [];
  for (let i: number = 0; i < givers.length; ++i) {
    const section: IRootSection = givers[i]!;
    if (section.body !== entry.body) continue;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.holder === section.holder) {
      last.end = section.interval.end;
    } else {
      runs.push({
        holder: section.holder,
        start: section.interval.start,
        end: section.interval.end,
      });
    }
  }
  if (runs.length === 0)
    runs.push({
      holder: entry.holder,
      start: entry.interval.start,
      end: entry.interval.end,
    });
  if (runs.length === 1) {
    const run = runs[0]!;
    const interval: IAutoMovieMotionInterval = { start: run.start, end: run.end };
    return [{
      body: entry.body,
      interval,
      holder: run.holder,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      get coordinates(): IAutoMovieResolvedPieces["coordinates"] {
        return entry.coordinates;
      },
      get still(): IAutoMovieResolvedPieces["still"] {
        return entry.still;
      },
    }];
  }
  return runs.map((run): IAutoMovieResolvedPieces => {
    const interval: IAutoMovieMotionInterval = { start: run.start, end: run.end };
    let cutCoords: IAutoMovieResolvedPieces["coordinates"] | undefined;
    return {
      body: entry.body,
      interval,
      holder: run.holder,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      get coordinates(): IAutoMovieResolvedPieces["coordinates"] {
        cutCoords ??= entry.coordinates.map((curve) =>
          curve === null ? null : cutCurve(curve, interval.start, interval.end),
        );
        return cutCoords;
      },
      get still(): IAutoMovieResolvedPieces["still"] {
        return entry.still;
      },
    };
  });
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

/**
 * Resolve the constant local transform of a rigid link frame (`fixed`, `offset`, or frozen `carried`)
 * relative to its owning link.
 */
function resolveOwnTransform(
  timed: ITimed,
  done: readonly IAutoMovieResolvedPieces[],
  at: number,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (frame.type === "fixed") return { success: true, value: frame.transform };
  if (frame.type !== "derived") return { success: true, value: WORLD_FRAME.transform };
  if (frame.rule.type === "offset") {
    const base: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveOwnTransform(
      timed,
      done,
      at,
      frame.of[0]!,
    );
    if (!base.success) return base;
    const { by, shift } = frame.rule;
    const local: IAutoMovieRigidTransform = {
      position: AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      }),
      rotation: by.rotation,
    };
    return {
      success: true,
      value: AutoMovieGeometryRigidTransform.prepareCompose(base.value)(local),
    };
  }
  if (frame.rule.type === "carried") {
    const to: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveOwnTransform(
      timed,
      done,
      at,
      frame.of[2]!,
    );
    if (!to.success) return to;
    const ends: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      done,
      [frame.of[0]!, frame.of[1]!],
      at,
      "right",
    );
    if (!ends.success) return ends;
    const [carried, from] = ends.value as readonly [IMoving, IMoving];
    const relative: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(
      AutoMovieGeometryRigidTransform.inverse(from.at),
    )(carried.at);
    return {
      success: true,
      value: AutoMovieGeometryRigidTransform.prepareCompose(to.value)(relative),
    };
  }
  return { success: true, value: WORLD_FRAME.transform };
}
