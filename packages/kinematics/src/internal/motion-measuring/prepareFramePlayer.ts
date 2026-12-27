import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { basedFrames } from "../frame-reading/basedFrames";
import { delayClock } from "../frame-reading/delayClock";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { holdLines } from "../frame-reading/holdLines";
import { readTracks } from "../frame-reading/readTracks";
import type { IPlayback } from "../staged-motion/IPlayback";
import type { IPlayedMoment } from "../staged-motion/IPlayedMoment";
import { holdsAt } from "../staged-motion/holdsAt";
import { liveParts } from "../staged-motion/liveParts";
import { massBodies } from "../staged-motion/massBodies";
import { playMoment } from "../staged-motion/playMoment";
import { prepareStagedMotion } from "../staged-motion/prepareStagedMotion";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { frameParts } from "./frameParts";
import { isLaidFrame } from "./isLaidFrame";
import { missingBody } from "./missingBody";
import { openMeasure } from "./openMeasure";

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
): IFramePlayer {
  const clock = delayClock(context.motion);
  const parts: readonly IAutoMovieResolvedFrame[] = frames.flatMap(frameParts);
  const rules: readonly IAutoMovieResolvedFrameDerived[] = parts.filter(
    (part) => part.type === "derived",
  );
  const weighs: boolean = rules.some(({ rule }) => rule.type === "mass");
  const named: ReadonlySet<number> = new Set(
    parts.flatMap((part) => (part.type === "derived" ? [...part.bodies] : [part.body])).filter(
      (body) => body >= 0,
    ),
  );
  const roots: Int32Array = Int32Array.from(rules.flatMap((part: IAutoMovieResolvedFrameDerived): number[] =>
    part.rule.type === "mass" ? [...part.bodies] : [],
  ));
  const selection: readonly number[] = [...named].sort((a, b) => a - b);
  function prepare(motion: IAutoMovieStagedMotion): Reader {
    const last = context.selected?.get(motion);
    if (last && last.weighs === weighs &&
        last.named.length === selection.length && last.roots.length === roots.length &&
        selection.every((body, index) => body === last.named[index]) &&
        roots.every((body, index) => body === last.roots[index]))
      return last.read;
    const read = build(motion);
    context.selected?.set(motion, { named: selection, roots, weighs, read });
    return read;
  }

  function build(motion: IAutoMovieStagedMotion): Reader {
    if (weighs) {
      // Include every possible carrier, even for a held or delayed mass.
      // A single sweep then sees each joint on the correct side of a split.
      const firstOf = firstExistence(motion);
      const weighed: ReadonlySet<number> = massBodies(motion, roots);
      const wants: Map<number, AutoMovieKinematicsTreeSweep.IWant> = new Map<number, AutoMovieKinematicsTreeSweep.IWant>();
      for (const body of weighed) wants.set(body, { mass: true });
      const playback: IPlayback = prepareStagedMotion(
        motion, motion.bodies.map((_: IAutoMovieStagedBody, i: number): boolean => named.has(i) || weighed.has(i)), wants,
      );
      return (second: number, side: AutoMovieCompilerSide, stated = false): IReading => {
        const played: IPlayedMoment = playMoment(playback, second, side, true, undefined, stated ? firstOf : undefined);
        return {
          sweeps: motion.bodies.map((_: IAutoMovieStagedBody, i: number): Sweeps[number] => played.bodies.get(i)?.links ?? null),
          relations: played.section.relations,
        };
      };
    }
    const reader: IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample> = AutoMovieKinematicsMotionPlaying.prepare({
      motion, bodies: Int32Array.from(selection),
    }).value;
    return (second: number, side: AutoMovieCompilerSide, stated = false): IReading => {
      const sample: IAutoMovieStagedSample = reader.read({ second, side, rates: true, stated });
      return {
        sweeps: sample.bodies.map((body: IAutoMovieStagedSample["bodies"][number]): Sweeps[number] => body.type === "absent" ? null : {
          frames: body.frames, velocities: body.velocities, derivatives: null, mass: null,
        }),
        relations: sample.relations,
      };
    };
  }
  const played: Reader = prepare(context.motion);
  const heldReader: Reader = (second, side) => played(second, side, true);
  const needsLaid: boolean = rules.some(isLaidFrame);
  const laid: Reader | null = needsLaid && context.laid ? prepare(context.laid) : null;
  const bodies: readonly AutoMovieKinematicsFrameReading.IBody[] = holdLines(context.motion.bodies, parts);
  const firstOf = firstExistence(context.motion);
  const hasTracks: boolean = context.tracks.length > 0;
  // Player-owned tables precomputed once per distinct `asked` array (fast path for `asked === frames`).
  const buildAskedTable = (asked: readonly IAutoMovieResolvedFrame[]): IPreparedAsked => {
    const own: readonly IAutoMovieResolvedFrame[] = asked === frames ? parts : asked.flatMap(frameParts);
    const present: readonly number[] = [...new Set(asked.flatMap(presentParts))];
    const based = basedFrames(asked);
    const delayed: readonly IAutoMovieResolvedFrameDerived[] = asked
      .flatMap(liveParts)
      .filter((part): part is IAutoMovieResolvedFrameDerived =>
        part.type === "derived" && part.rule.type === "delayed");
    const held: readonly IAutoMovieResolvedFrameDerived[] = own.filter(
      (part): part is IAutoMovieResolvedFrameDerived =>
        part.type === "derived" && part.rule.type === "held",
    );
    return { present, based, delayed, held };
  };
  const defaultTable: IPreparedAsked = buildAskedTable(frames);
  const canonicalHeld: ReadonlySet<IAutoMovieResolvedFrameDerived> = new Set(
    defaultTable.held,
  );
  // Reusable 1-element scratch buffer; only used after recursive `place` calls complete.
  const shareBuf: Float64Array = new Float64Array(1);
  // Memoize only canonical `held` frames from the prepared graph so ad-hoc asked arrays never grow memory.
  const heldCache: Map<
    IAutoMovieResolvedFrameDerived,
    AutoMovieKinematicsFrameReading.IKept | IMeasureOpen
  > = new Map();
  // Active recursion guards so malformed cyclic in-memory held/delayed graphs fail cleanly instead of overflowing.
  const activeHeld: Set<IAutoMovieResolvedFrameDerived> = new Set();
  const activeDelayed: Set<IAutoMovieResolvedFrameDerived> = new Set();
  const placeIn = (reader: Reader, ...[asked, second, side]: Parameters<IFramePlayer["place"]>): ReturnType<IFramePlayer["place"]> => {
    const { present, based, delayed, held } =
      asked === frames ? defaultTable : buildAskedTable(asked);
    for (let i: number = 0; i < present.length; ++i) {
      const absent: IMeasureOpen | null = missingBody(
        context.motion.bodies[present[i]!]!,
        second,
        reader === heldReader && firstOf(present[i]!) === second ? "right" : side,
      );
      if (absent) return absent;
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
      const then = delayedSecond(
        part,
        second,
        side,
        context.motion.interval.start,
        firstOf,
        clock,
      );
      activeDelayed.add(part);
      const placed = placeIn(played, part.of, then.second, then.side);
      activeDelayed.delete(part);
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
        if (!(then >= start && then <= end)) {
          cached = { type: "open", missing: `the second of moment ${part.moment}`, halve: false };
        } else {
          activeHeld.add(part);
          const placed = placeIn(heldReader, part.of, then, then === start ? "right" : "left");
          activeHeld.delete(part);
          cached = "type" in placed ? placed : { frame: part, at: placed[0]!.at };
        }
        if (isCanonical) heldCache.set(part, cached);
      }
      if ("type" in cached) return cached;
      kept.push(cached);
    }
    const sweptLinks: IReading = reader(second, side);
    const sweptBases: IReading | undefined = laid?.(second, side);
    // Reuse section-precomputed active relation indices and evaluate each lead share curve.
    const activeRelations: AutoMovieKinematicsFrameReading.IRelation[] = [];
    for (let i: number = 0; i < sweptLinks.relations.length; ++i) {
      const relation = context.motion.relations[sweptLinks.relations[i]!]!;
      if (!holdsAt(relation.interval, second, side)) continue;
      shareBuf[0] = 1;
      if (relation.lead >= 0)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          context.motion.curves[relation.lead]!,
          second,
          side,
          shareBuf,
        );
      activeRelations.push({
        a: relation.a,
        b: relation.b,
        lead: shareBuf[0]!,
      });
    }
    const answer = AutoMovieKinematicsFrameReading.place({
      bodies,
      relations: activeRelations,
      loose: [],
      frames: asked,
      links: sweptLinks.sweeps,
      bases: sweptBases ? sweptBases.sweeps : null,
      kept,
      tolerance: context.staging.staging.tolerance.distance,
    });
    return answer.success ? answer.value : openMeasure(answer);
  };
  return { place: (asked, second, side) => placeIn(played, asked, second, side) };
}
interface IPreparedAsked {
  readonly present: readonly number[];
  readonly based: ReturnType<typeof basedFrames>;
  readonly delayed: readonly IAutoMovieResolvedFrameDerived[];
  readonly held: readonly IAutoMovieResolvedFrameDerived[];
}
type Reader = IMeasureContext.ISelection["read"];
type IReading = ReturnType<Reader>;
type Sweeps = IReading["sweeps"];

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
    for (let i: number = 0; i < node.of.length; ++i)
      visit(node.of[i]!);
    active.delete(node);
    for (let i: number = 0; i < node.bodies.length; ++i)
      out.push(node.bodies[i]!);
  };
  visit(frame);
  return out;
}
