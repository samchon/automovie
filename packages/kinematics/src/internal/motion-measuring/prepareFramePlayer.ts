import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { basedFrames } from "../frame-reading/basedFrames";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { holdLines } from "../frame-reading/holdLines";
import { readTracks } from "../frame-reading/readTracks";
import { holdsAt } from "../staged-motion/holdsAt";
import { liveParts } from "../staged-motion/liveParts";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { frameParts } from "./frameParts";
import { isLaidFrame } from "./isLaidFrame";
import { missingBody } from "./missingBody";
import { openMeasure } from "./openMeasure";
import { weighSample } from "./weighSample";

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
  const chosen = weighs
    ? {}
    : { bodies: Int32Array.from([...named].sort((a, b) => a - b)) };
  const masses: readonly (readonly IAutoMovieRigMass[])[] | null = weighs
    ? context.motion.bodies.map(({ rig }) => weighLinks(rig).masses)
    : null;
  const played: Reader | null = AutoMovieKinematicsMotionPlaying.prepare({
    motion: context.motion,
    ...chosen,
  }).value;
  const needsLaid: boolean = rules.some(isLaidFrame);
  const laid: Reader | null =
    needsLaid && context.laid
      ? AutoMovieKinematicsMotionPlaying.prepare({ motion: context.laid, ...chosen }).value
      : null;

  const sweep = (
    motion: IAutoMovieStagedMotion,
    reader: Reader | null,
    second: number,
    side: AutoMovieCompilerSide,
  ): { readonly sweeps: Sweeps; readonly relations: Int32Array } | IMeasureOpen => {
    if (!reader)
      return { type: "open", missing: "a motion that is not damaged", halve: false };
    const sample: IAutoMovieStagedSample = reader.read({ second, side, rates: true });
    const weighed: Sweeps | IMeasureOpen = weighSample(motion, sample, masses);
    if ("type" in weighed) return weighed;
    return {
      sweeps: weighed,
      relations: sample.relations,
    };
  };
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
  const askedTables: Map<readonly IAutoMovieResolvedFrame[], IPreparedAsked> = new Map([
    [frames, defaultTable],
  ]);
  // Reusable 1-element scratch buffer; only used after recursive `place` calls complete.
  const shareBuf: Float64Array = new Float64Array(1);
  // Precompute/memoize constant `held` frames so repeated reads never re-evaluate them.
  const heldCache: Map<
    IAutoMovieResolvedFrameDerived,
    AutoMovieKinematicsFrameReading.IKept | IMeasureOpen
  > = new Map();
  const place: IFramePlayer["place"] = (asked, second, side) => {
    let table: IPreparedAsked | undefined = asked === frames ? defaultTable : askedTables.get(asked);
    if (table === undefined) {
      table = buildAskedTable(asked);
      askedTables.set(asked, table);
    }
    const { present, based, delayed, held } = table;
    for (let i: number = 0; i < present.length; ++i) {
      const absent: IMeasureOpen | null = missingBody(
        context.motion.bodies[present[i]!]!,
        second,
        side,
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
      const then = delayedSecond(
        part,
        second,
        side,
        context.motion.interval.start,
        firstOf,
      );
      const placed = place(part.of, then.second, then.side);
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
      let cached = heldCache.get(part);
      if (cached === undefined) {
        const then: number = context.schedule.seconds[part.moment]!;
        const { start, end } = context.motion.interval;
        if (!(then >= start && then <= end)) {
          cached = { type: "open", missing: `the second of moment ${part.moment}`, halve: false };
        } else {
          const placed = place(part.of, then, then === end ? "left" : "right");
          cached = "type" in placed ? placed : { frame: part, at: placed[0]!.at };
        }
        heldCache.set(part, cached);
      }
      if ("type" in cached) return cached;
      kept.push(cached);
    }
    const sweptLinks = sweep(
      context.motion,
      played,
      second,
      side,
    );
    if ("type" in sweptLinks) return sweptLinks;
    const sweptBases = needsLaid && context.laid
      ? sweep(context.laid, laid, second, side)
      : null;
    if (sweptBases && "type" in sweptBases) return sweptBases;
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
  return { place };
}
interface IPreparedAsked {
  readonly present: readonly number[];
  readonly based: ReturnType<typeof basedFrames>;
  readonly delayed: readonly IAutoMovieResolvedFrameDerived[];
  readonly held: readonly IAutoMovieResolvedFrameDerived[];
}
type Sweeps = readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];

type Reader = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;

/** Bodies that a frame reads at its own second in this motion, so not those of another moment or of another movement. */
function presentParts(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body >= 0 ? [frame.body] : [];
  if (
    frame.rule.type === "held" ||
    frame.rule.type === "delayed" ||
    (frame.rule.type === "base" &&
    !isLaidFrame(frame))
  )
    return [];
  return [...frame.of.flatMap(presentParts), ...frame.bodies];
}
