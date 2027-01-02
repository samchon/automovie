import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { basedFrames } from "../frame-reading/basedFrames";
import { delayClock } from "../frame-reading/delayClock";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { holdLines } from "../frame-reading/holdLines";
import { readTracks } from "../frame-reading/readTracks";
import { holdsAt } from "../staged-motion/holdsAt";
import type { ILooseTrack } from "../staged-motion/ILooseTrack";
import { liveParts } from "../staged-motion/liveParts";
import { placeTracks } from "../staged-motion/placeTracks";
import { trackLoose } from "../staged-motion/trackLoose";
import type { IFramePlayer } from "./IFramePlayer";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameReading } from "./IFrameReading";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { frameParts } from "./frameParts";
import { isLaidFrame } from "./isLaidFrame";
import { missingBody } from "./missingBody";
import { openMeasure } from "./openMeasure";
import { prepareFrameReaders } from "./prepareFrameReaders";

/**
 * Prepare a motion for the placing of some frames.
 *
 * Bodies that the frames do not read are not computed, except for a frame on a mass, which
 * reads all that its bodies carry. A frame that stays from another moment is placed there
 * first, and one with a delay that long before. One of another movement is read from its own curves, and one of the report in the
 * motion before its corrections.
 */
export function prepareFramePlayer(
  context: IMeasureContext,
  frames: readonly IAutoMovieResolvedFrame[],
  along?: IAutoMovieStagedCurve,
): IFramePlayer {
  const parts: readonly IAutoMovieResolvedFrame[] = frames.flatMap(frameParts);
  const rules: readonly IAutoMovieResolvedFrameDerived[] = parts.filter(
    (part) => part.type === "derived",
  );
  let clock: ReturnType<typeof delayClock> | null = rules.some(
    ({ rule }) => rule.type === "delayed",
  )
    ? delayClock(context.motion)
    : null;
  const weighs: boolean = rules.some(({ rule }) => rule.type === "mass");
  const named: ReadonlySet<number> = new Set(
    parts.flatMap((part) => (part.type === "derived" ? [...part.bodies] : [part.body])).filter(
      (body) => body >= 0,
    ),
  );
  const roots: Int32Array | null = weighs
    ? Int32Array.from(
        rules.flatMap((part) =>
          part.rule.type === "mass" ? [...part.bodies] : [],
        ),
      )
    : null;
  const select: ReturnType<typeof prepareFrameReaders> = context.selectBodies ??
    prepareFrameReaders(context.motion, context.laid);
  const played: IFrameReader = select(context.motion, named, roots);
  const heldReader: IFrameReader = Object.assign(
    (second: Parameters<IFrameReader>[0], side: Parameters<IFrameReader>[1]) =>
      played(second, side, true),
    played.playback ? { playback: played.playback } : {},
  );
  const laid: IFrameReader | null = context.laid && rules.some(isLaidFrame)
    ? select(context.laid, named, roots)
    : null;
  const defaultLooseTracks: readonly ILooseTrack[] =
    played.playback !== undefined && parts.some((part) => part.type === "loose")
      ? trackLoose(played.playback, parts, along)
      : [];
  const bodies: readonly AutoMovieKinematicsFrameReading.IBody[] = holdLines(
    context.motion.bodies,
    parts,
  );
  const firstOf = firstExistence(context.motion);
  const hasTracks: boolean = context.tracks.length > 0;
  // Player-owned tables precomputed once per distinct `asked` array (fast path for `asked === frames`).
  const buildAskedTable = (
    asked: readonly IAutoMovieResolvedFrame[],
  ): IPreparedAsked => {
    const own: readonly IAutoMovieResolvedFrame[] = asked === frames
      ? parts
      : asked.flatMap(frameParts);
    const present: readonly number[] = [
      ...new Set(asked.flatMap(presentParts)),
    ];
    const based = basedFrames(asked);
    // Held and delayed frames read their masses in their own recursive call.
    const live = asked.flatMap(liveParts);
    const needsMass = live.some((part) => part.type === "derived" && part.rule.type === "mass");
    const delayed: readonly IAutoMovieResolvedFrameDerived[] = live.filter(
      (part): part is IAutoMovieResolvedFrameDerived =>
        part.type === "derived" && part.rule.type === "delayed",
    );
    const held: readonly IAutoMovieResolvedFrameDerived[] = own.filter(
      (part): part is IAutoMovieResolvedFrameDerived =>
        part.type === "derived" && part.rule.type === "held",
    );
    const hasLoose: boolean = own.some((part) => part.type === "loose");
    return { present, based, delayed, held, own, hasLoose, needsMass };
  };
  const defaultTable: IPreparedAsked = buildAskedTable(frames);
  const canonicalHeld: ReadonlySet<IAutoMovieResolvedFrameDerived> = new Set(
    defaultTable.held,
  );
  // Reusable 1-element scratch buffer; only used after recursive `place` calls complete.
  let shareBuf: Float64Array | undefined;
  // Memoize only canonical `held` frames from the prepared graph so ad-hoc asked arrays never grow memory.
  const heldCache: Map<
    IAutoMovieResolvedFrameDerived,
    AutoMovieKinematicsFrameReading.IKept | IMeasureOpen
  > = new Map();
  // Active recursion guards so malformed cyclic in-memory held/delayed graphs fail cleanly instead of overflowing.
  const activeHeld: Set<IAutoMovieResolvedFrameDerived> = new Set();
  const activeDelayed: Set<IAutoMovieResolvedFrameDerived> = new Set();
  const placeIn = (
    reader: IFrameReader,
    ...[asked, second, side]: Parameters<IFramePlayer["place"]>
  ): ReturnType<IFramePlayer["place"]> => {
    const { present, based, delayed, held, own, hasLoose, needsMass } =
      asked === frames ? defaultTable : buildAskedTable(asked);
    for (let i: number = 0; i < present.length; ++i) {
      const absent: IMeasureOpen | null = missingBody(
        context.motion.bodies[present[i]!]!,
        second,
        reader === heldReader && firstOf(present[i]!) === second
          ? "right"
          : side,
      );
      if (absent) return absent;
    }
    if (context.motion.unread?.length) {
      const omitted: IMeasureOpen | null = unreadForFrames(
        context,
        asked,
        second,
        side,
        reader === heldReader,
        firstOf,
      );
      if (omitted) return omitted;
    }
    const kept: AutoMovieKinematicsFrameReading.IKept[] = hasTracks
      ? [...readTracks(context.tracks, asked, second, side)]
      : [];
    for (let i: number = 0; i < based.length; ++i) {
      const part = based[i]!;
      if (
        part.type === "loose" ||
        part.rule.type !== "base" ||
        (isLaidFrame(part) ? context.laid !== null : kept.some((
        { frame },
      ) => frame === part))
      )
        continue;
      const missing: string = isLaidFrame(part)
        ? "motion before the corrections"
        : part.rule.without
          ? `motion without ${part.rule.without.join(", ")}`
          : "motion of the bases alone";
      return { type: "open", missing, halve: false };
    }
    for (let i: number = 0; i < delayed.length; ++i) {
      const part: IAutoMovieResolvedFrameDerived = delayed[i]!;
      if (activeDelayed.has(part))
        return { type: "open", missing: "an acyclic delayed frame", halve: false };
      clock ??= delayClock(context.motion);
      const activeClock = clock;
      const then = delayedSecond(
        part,
        second,
        side,
        context.motion.interval.start,
        firstOf,
        activeClock,
      );
      activeDelayed.add(part);
      let placed: ReturnType<IFramePlayer["place"]>;
      try {
        placed = placeIn(played, part.of, then.second, then.side);
      } finally {
        activeDelayed.delete(part);
      }
      if ("type" in placed) return placed;
      const { at, velocity } = placed[0]!;
      kept.push({
        frame: part,
        at,
        ...(then.stands || velocity === null ? {} : { velocity }),
      });
    }
    for (let i: number = 0; i < held.length; ++i) {
      const part: IAutoMovieResolvedFrameDerived = held[i]!;
      if (activeHeld.has(part))
        return { type: "open", missing: "an acyclic held frame", halve: false };
      const isCanonical: boolean = canonicalHeld.has(part);
      let cached = isCanonical ? heldCache.get(part) : undefined;
      if (cached === undefined) {
        const then: number = context.schedule.seconds[part.moment]!;
        const { start, end } = context.motion.interval;
        if (then < start || then > end) {
          cached =
            { type: "open", missing: `the second of moment ${part.moment}`, halve: false };
        } else {
          activeHeld.add(part);
          let placed: ReturnType<IFramePlayer["place"]>;
          try {
            placed =
              placeIn(heldReader, part.of, then, then === start ? "right" : "left");
          } finally {
            activeHeld.delete(part);
          }
          cached =
            "type" in placed ? placed : { frame: part, at: placed[0]!.at };
        }
        if (isCanonical) heldCache.set(part, cached);
      }
      if ("type" in cached) return cached;
      kept.push(cached);
    }
    const sweptLinks: IFrameReading = reader(second, side);
    const sweptBases: IFrameReading | undefined = laid?.(second, side);
    // Only a mass frame follows the active shares to find carried bodies.
    const count = needsMass ? sweptLinks.relations.length : 0;
    let activeRelations: AutoMovieKinematicsFrameReading.IRelation[] | undefined;
    for (let i: number = 0; i < count; ++i) {
      const relation = context.motion.relations[sweptLinks.relations[i]!]!;
      if (!holdsAt(relation.interval, second, side)) continue;
      let lead = 1;
      if (relation.lead >= 0) {
        shareBuf ??= new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          context.motion.curves[relation.lead]!,
          second,
          side,
          shareBuf,
        );
        lead = shareBuf[0]!;
      }
      (activeRelations ??= []).push({ a: relation.a, b: relation.b, lead });
    }
    const looseTracks: readonly ILooseTrack[] =
      !hasLoose || reader.playback === undefined
        ? []
        : asked === frames && reader.playback === played.playback
          ? defaultLooseTracks
          : trackLoose(reader.playback, own);
    const loose: readonly AutoMovieKinematicsFrameReading.ILoose[] =
      looseTracks.length > 0 && sweptLinks.played !== undefined
        ? placeTracks(looseTracks, sweptLinks.played)
        : [];
    const answer = AutoMovieKinematicsFrameReading.place({
      bodies,
      relations: activeRelations ?? NO_RELATIONS,
      loose,
      frames: asked,
      links: sweptLinks.sweeps,
      bases: sweptBases ? sweptBases.sweeps : null,
      kept,
      tolerance: context.staging.staging.tolerance.distance,
    });
    return answer.success ? answer.value : openMeasure(answer);
  };
  return {
    place: (asked, second, side) => placeIn(played, asked, second, side),
  };
}

const NO_RELATIONS: readonly AutoMovieKinematicsFrameReading.IRelation[] = [];

interface IPreparedAsked {
  readonly present: readonly number[];
  readonly based: ReturnType<typeof basedFrames>;
  readonly delayed: readonly IAutoMovieResolvedFrameDerived[];
  readonly held: readonly IAutoMovieResolvedFrameDerived[];
  readonly own: readonly IAutoMovieResolvedFrame[];
  readonly hasLoose: boolean;
  readonly needsMass: boolean;
}

/** Bodies that a frame reads at its own second in this motion, so not those of another moment or of another movement. */
function presentParts(frame: IAutoMovieResolvedFrame): readonly number[] {
  const out: number[] = [];
  const active: Set<IAutoMovieResolvedFrame> = new Set();
  const visit = (node: IAutoMovieResolvedFrame): void => {
    if (active.has(node)) return;
    if (node.type !== "derived") {
      if (node.body >= 0) out.push(node.body);
      return;
    }
    if (
      node.rule.type === "held" ||
      node.rule.type === "delayed" ||
      (node.rule.type === "base" && !isLaidFrame(node))
    )
      return;
    active.add(node);
    for (let i: number = 0; i < node.of.length; ++i) visit(node.of[i]!);
    active.delete(node);
    for (let i: number = 0; i < node.bodies.length; ++i)
      out.push(node.bodies[i]!);
  };
  visit(frame);
  return out;
}

/**
 * Verify that no frame chain (nor any active carrier holding it at `second`, `side`) reads
 * a root or coordinate recorded in `motion.unread`.
 */
function unreadForFrames(
  context: IMeasureContext,
  asked: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  isHeldReader: boolean,
  firstOf: (body: number) => number,
): IMeasureOpen | null {
  const unread = context.motion.unread;
  if (!unread || unread.length === 0) return null;
  const { bodies, relations } = context.motion;
  // Track required root + coordinates per body (`null` = all coordinates needed).
  const needs = new Map<number, { root: boolean; coords: Set<number> | null }>();
  const ensure = (body: number): { root: boolean; coords: Set<number> | null } => {
    let entry = needs.get(body);
    if (entry === undefined) {
      entry = { root: false, coords: new Set<number>() };
      needs.set(body, entry);
    }
    return entry;
  };
  const requireWhole = (body: number): void => {
    if (body < 0 || body >= bodies.length) return;
    const entry = ensure(body);
    entry.root = true;
    entry.coords = null;
  };
  const requireLink = (body: number, link: number): void => {
    if (body < 0 || body >= bodies.length) return;
    const entry = ensure(body);
    entry.root = true;
    if (entry.coords === null || link <= 0) return;
    const { rig } = bodies[body]!;
    const chain = new Set<number>();
    let cur = link;
    while (cur > 0 && cur < rig.links.length && !chain.has(cur)) {
      chain.add(cur);
      cur = rig.links[cur]!.parent;
    }
    for (let c = 0; c < rig.coordinates.length; ++c)
      if (chain.has(rig.coordinates[c]!.link)) entry.coords.add(c);
  };
  const seenFrames = new Set<IAutoMovieResolvedFrame>();
  const collectFrame = (node: IAutoMovieResolvedFrame): void => {
    if (seenFrames.has(node)) return;
    seenFrames.add(node);
    if (node.type === "fixed") {
      requireLink(node.body, node.link);
      return;
    }
    if (node.type === "loose") {
      requireWhole(node.body);
      return;
    }
    if (
      node.rule.type === "held" ||
      node.rule.type === "delayed" ||
      (node.rule.type === "base" && !isLaidFrame(node))
    )
      return;
    for (let i = 0; i < node.of.length; ++i) collectFrame(node.of[i]!);
    for (let i = 0; i < node.bodies.length; ++i) requireWhole(node.bodies[i]!);
  };
  for (let i = 0; i < asked.length; ++i) collectFrame(asked[i]!);

  // Follow active held placements so an unread carrier cannot silently hold a carried body.
  const expanded = new Set<number>();
  const queue: number[] = [...needs.keys()];
  while (queue.length > 0) {
    const body = queue.pop()!;
    if (expanded.has(body)) continue;
    expanded.add(body);
    const effectiveSide: AutoMovieCompilerSide =
      isHeldReader && firstOf(body) === second ? "right" : side;
    const staged = bodies[body]!;
    for (let p = 0; p < staged.placements.length; ++p) {
      const placement = staged.placements[p]!;
      if (placement.type !== "held" || !holdsAt(placement.interval, second, effectiveSide))
        continue;
      const beforeSize = needs.size;
      requireLink(placement.body, placement.link);
      const rel = relations[placement.relation];
      if (rel) {
        collectFrame(rel.a);
        collectFrame(rel.b);
      }
      if (needs.size > beforeSize)
        for (const nextBody of needs.keys())
          if (!expanded.has(nextBody)) queue.push(nextBody);
    }
  }

  for (let g = 0; g < unread.length; ++g) {
    const gap = unread[g]!;
    const req = needs.get(gap.body);
    if (req === undefined) continue;
    const effectiveSide: AutoMovieCompilerSide =
      isHeldReader && firstOf(gap.body) === second ? "right" : side;
    if (!holdsAt(gap.interval, second, effectiveSide)) continue;
    if (req.root && gap.root)
      return { type: "open", missing: `unread motion of body ${bodies[gap.body]!.id}`, halve: false };
    if (gap.coordinates.length > 0) {
      if (req.coords === null)
        return { type: "open", missing: `unread motion of body ${bodies[gap.body]!.id}`, halve: false };
      for (let c = 0; c < gap.coordinates.length; ++c)
        if (req.coords.has(gap.coordinates[c]!))
          return { type: "open", missing: `unread motion of body ${bodies[gap.body]!.id}`, halve: false };
    }
  }
  return null;
}
