import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsInfluencePreparing,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { writeSize } from "../curve-writing/writeSize";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { doubtFrame } from "../frame-moving/doubtFrame";
import { isSameFrame } from "../frame-moving/isSameFrame";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { trackStated } from "../frame-moving/trackStated";
import { bearersOfFrame } from "../frame-owners/bearersOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { knownOfLoose } from "../loose-running/knownOfLoose";
import { groupsOfMass } from "../mass-leading/groupsOfMass";
import { massesOfFrame } from "../mass-leading/massesOfFrame";
import { massesOfLinks } from "../mass-leading/massesOfLinks";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { statementInterval } from "../schedule-setting/statementInterval";
import { reachedSpans } from "../span-correcting/reachedSpans";
import { framesOfLaw } from "./framesOfLaw";

/**
 * Write the influences that reach some bodies as the services of physics take them.
 *
 * Every frame is handed over by its rule, whatever carries it. A push on it acts at its origin, on
 * whoever bears it, and physics shares it among several by their weights. One on matter that is found now
 * is handed over as its points, which bear it by theirs. Only frames that give axes or a
 * place in a finished movement come with their curves. One on a loose part whose movement comes behind that of the
 * bodies is read where the part lies on its body in the shape that is known, which is told. An influence that reaches
 * none of the bodies, or that acts at another time, is not in the answer.
 *
 * One on a common mass is written anew where a body is taken up or let go, so a statement may give
 * several laws. A tie that cannot be stretched is no force. A run of loose things holds it, and between
 * bodies that are led `measureStruts` tells how far it is passed.
 *
 * @param props.pieces The finished movement.
 * @param props.runs What ran in it. Absent, nothing did.
 * @param props.bodies The bodies for which it is asked.
 * @param props.owns Whether physics takes a push on a link of one of these.
 * @param props.finds Whether physics finds the movement of a part only now, so that the finished movement
 *   does not tell where it is. Absent, it tells it of all.
 * @param props.interval Seconds that are asked. What is found now is found from their begin on.
 * @param props.doubt Takes the number of a statement, and where a rule in its frames names no single frame. It is
 *   called while the laws are read, and puts functions into the answer. The finding has no place in the declaration
 *   yet, so that it can be kept for another edition. Absent, nothing of it is told.
 * @param props.tell Takes the other findings, each at its statement.
 */
export function readLaws(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly runs?: IMovement["runs"];
  readonly bodies: readonly number[];
  readonly owns: (body: number, link: number) => boolean;
  readonly finds?: (part: IPart) => boolean;
  readonly interval: IAutoMovieMotionInterval;
  readonly doubt?: (statement: number, finding: IPasses.IFinding) => void;
  readonly tell: IPasses["tell"];
}): readonly ILaw[] {
  const { timed, pieces, runs = [], bodies, owns, interval, doubt: hear } = props;
  const { finds = () => false } = props;
  const { staging, schedule: { seconds } } = timed;
  const bodySet: ReadonlySet<number> = new Set(bodies);
  const carries = ({ body, link }: IOnLink): boolean =>
    bodySet.has(body) && owns(body, link);
  /** Whether a frame lies on points of matter whose movement is found now. */
  const isOnFound = (frame: IAutoMovieResolvedFrame): boolean => {
    if (frame.type === "loose")
      return finds({ body: frame.body, link: null, loose: staging.bodies[frame.body]!.rig.sites[frame.site]!.loose });
    return frame.type === "derived" &&
      !stays(frame) &&
      frame.of.some(isOnFound);
  };

  const result: ILaw[] = [];
  for (let statement: number = 0; statement < staging.statements.length; ++statement) {
    const resolved = staging.statements[statement]!;
    const { statement: influence } = resolved;
    if (influence.type !== "influence") continue;
    if (influence.law.type === "tie" && influence.law.stretch === null) continue;
    const { frames, sets } = resolved;
    const { law } = influence;
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    // Its moment waits for something that never comes.
    if (whole.start > whole.end) continue;
    const tell = (finding: IPasses.IFinding): void => props.tell(placeFinding(staging, statement, finding));

    /** The bodies of a common mass with all that they carry in some seconds. */
    const groupIn = (during: IAutoMovieMotionInterval) => (
      named: Int32Array,
    ): readonly number[] => [
      ...new Set([...named, ...groupsOfMass(timed, named, during).flatMap((
        { on },
      ) => on)]),
    ];
    const bearers = (
      frame: IAutoMovieResolvedFrame,
    ): ReturnType<typeof bearersOfFrame> => bearersOfFrame(frame, groupIn(whole));
    /** Whether a push on a frame reaches one of the bodies. */
    const isBorne = (frame: IAutoMovieResolvedFrame): boolean =>
      isOnFound(frame) ||
      bearers(frame).some(({ body, link }) =>
        link !== "matter" && bodySet.has(body) && (link === "any" ? staging.bodies[body]!.rig.links.some((
          _,
          one,
        ) => owns(body, one)) : owns(body, link)),
      );
    if (law.type === "force" || law.type === "impulse") {
      if (bearers(frames[0]!).length === 0) {
        tell(
          stagingFinding({
            kind: "unsupported",
            segments: ["law", "at"],
            value: law.type,
            expected: "A place on a body",
            reason: "The place at which it acts belongs to the world or to a movement that is only read, and nothing there takes a push. It has no effect.",
            fix: "Name a link or a site of the body that is pushed.",
          }),
        );
        continue;
      }
      if (!isBorne(frames[0]!)) continue;
    } else if (
      law.type === "tie" ? !frames.some(isBorne) : !sets[0]!.carried && !sets[0]!.parts.some((
      { body },
    ) => bodySet.has(body))
    )
      continue;

    const exists: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, whole);
    if (
      exists === null || (law.type === "impulse" && exists.start > whole.start)
    ) {
      tell(
        stagingFinding({
          kind: "missing",
          segments: ["law"],
          value: law.type,
          expected: "Bodies that exist while it acts",
          reason: `What its frames lie on does not exist between ${whole.start} s and ${whole.end} s, so it has no effect.`,
          fix: "Let these bodies exist in that time, or name other frames.",
        }),
      );
      continue;
    }
    const life: IAutoMovieMotionInterval | null = knownLife(frames, exists);
    if (life === null || life.end < exists.end)
      tell(
        stagingFinding({
          kind: "uncalculated",
          severity: "warning",
          segments: ["law"],
          value: life === null ? exists.start : life.end,
          expected: "Matter whose movement is known where it is read",
          reason: `One of its frames lies on a loose part that comes to its movement behind the bodies of this influence. From ${life === null ? exists.start : life.end} s on the part is taken to go along with its body in ${life === null ? "the shape that its rig lays" : "its last shape"}.`,
          fix: "Name a frame on a link to state another place.",
        }),
      );

    const acts: IAutoMovieMotionInterval = law.type === "impulse" ? { start: exists.start, end: exists.start } : exists;
    if (
      law.type === "impulse" ? acts.start < interval.start || interval.end < acts.start : !overlapInTime(acts, interval)
    )
      continue;
    const reached: ReturnType<typeof reachedSpans> =
      law.type === "field" || law.type === "fluid"
        ? reachedSpans(timed, sets[0]!, law.on.only !== undefined, acts).flatMap((
          { on, only, during },
        ) => {
            const own: readonly number[] = on.filter((body) => bodySet.has(body));
            const parts = only?.filter(({ body }) => bodySet.has(body));
            return own.length === 0 || parts?.length === 0 ? [] : [{ on: own, during, ...(parts === undefined ? {} : { only: parts }) }];
          })
        : [];
    if ((law.type === "field" || law.type === "fluid") && reached.length === 0)
      continue;

    /** Doubts that are told already. Each is told once, where it comes first. */
    const doubts: Set<string> = new Set();
    const borders: readonly number[] = secondsWithin(
      acts,
      frames.flatMap(massesOfFrame).flatMap((named) => groupsOfMass(timed, named, acts).map((
        { during },
      ) => during.start)),
    );
    const periods: readonly IAutoMovieMotionInterval[] = borders.length === 1
      ? [acts]
      : borders.slice(1).map((end, index) => ({ start: borders[index]!, end }));
    for (const during of periods) {
      if (during !== acts && !overlapInTime(during, interval)) continue;
      const written: IAutoMovieMotionInterval = { start: Math.max(during.start, interval.start), end: Math.min(during.end, interval.end) };
      const scalar = law.type === "tie" ? law.length : law.type === "impulse" ? 1 : (law.size ?? 1);
      const curve: IAutoMovieStagedCurve | null = writeSize(seconds, resolved, scalar, written);
      if (curve === null) {
        tell(
          stagingFinding({
            kind: "missing",
            segments: ["law", law.type === "tie" ? "length" : "size"],
            value: null,
            expected: "A key at a moment that comes",
            reason: "No key of this number has a second, so nothing states it. The influence is left out.",
            fix: "State a key at a moment that happens, or a plain number.",
          }),
        );
        continue;
      }
      const base = { statement, during, size: scalar === 1 ? null : curve };
      const known: { readonly frame: IAutoMovieResolvedFrame; readonly move: IRootCurves | null }[] = [];
      const { place, bear }: ReturnType<typeof framesOfLaw> = framesOfLaw({
        staging,
        carries,
        finds,
        groupOf: groupIn(during),
        weigh: (body) => massesOfLinks(staging, pieces, body, written.start, timed.passes.weighRig?.(staging.bodies[body]!.rig).masses),
        track: (frame) => {
          const same = known.find((one) => isSameFrame(one.frame, frame));
          if (same !== undefined) return same.move;
          const move: IRootCurves | null = trackStated({
            timed,
            pieces,
            runs,
            frame,
            finds,
            begin: interval.start,
            interval: written,
            name: "The frame of an influence",
            segments: ["law"],
            tell,
          });
          known.push({ frame, move });
          return move;
        },
        ...(hear && {
          undecided: (second, doubt) => {
            if (doubts.has(doubt)) return;
            doubts.add(doubt);
            hear(statement, doubtFrame(second, doubt));
          },
        }),
      });
      switch (law.type) {
        case "force":
        case "impulse": {
          const [at, axes]: readonly [IFrame | null, IFrame | null] = [bear(frames[0]!), place(frames[1]!)];
          if (at === null || axes === null) continue;
          const push = { ...base, at, in: axes, moment: law.moment ?? null };
          result.push(law.type === "force" ? { ...push, type: "force", force: law.force } : { ...push, type: "impulse", impulse: law.impulse });
          break;
        }
        case "field": {
          const axes: IFrame | null = place(frames[0]!);
          if (axes === null) continue;
          for (const span of spansIn(during))
            result.push({ ...base, ...span, type: "field", in: axes, even: law.even ?? null, central: law.central ?? 0 });
          break;
        }
        case "fluid": {
          const surface: IFrame | null = place(frames[0]!);
          if (surface === null) continue;
          const { bounded, waves, density, viscosity, flow, shear, gusts, water } = law;
          // Only a water reference resolved by the compiler carries a volume.
          const selected:
            | (typeof water & Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid, "volume">)
            | undefined = water;
          const volume = selected?.volume;
          let level: IAutoMovieStagedCurve | null | undefined;
          if (water?.level !== undefined) {
            level = writeSize(seconds, resolved, water.level, written);
            if (level === null) {
              tell(
                stagingFinding({
                  kind: "missing",
                  segments: ["law", "water", "level"],
                  value: null,
                  expected: "A key at a moment that comes",
                  reason: "No key of the water level has a second, so nothing states it. The influence is left out.",
                  fix: "State a key at a moment that happens, or a plain number.",
                }),
              );
              continue;
            }
          }
          for (const span of spansIn(during))
            result.push({
              ...base,
              ...span,
              type: "fluid",
              surface,
              bounded,
              density,
              viscosity,
              flow,
              ...(waves === undefined ? {} : { waves }),
              ...(shear === undefined ? {} : { shear }),
              ...(gusts === undefined ? {} : { gusts }),
              ...(volume === undefined ? {} : { volume }),
              ...(level === undefined ? {} : { level }),
            });
          break;
        }
        case "tie": {
          const [a, b, ...over] = frames.map((frame) => bear(frame));
          if (!a || !b || over.includes(null)) continue;
          result.push({
            ...base,
            size: null,
            type: "tie",
            a,
            b,
            over: over.flatMap((one) => (one === null ? [] : [one])),
            length: curve,
            stretch: law.stretch!,
            damping: law.damping ?? 0,
            breaks: law.breaks ?? null,
          });
          break;
        }
      }
    }

    /** What a field or a fluid reaches in a part of its time. */
    function spansIn(during: IAutoMovieMotionInterval): typeof reached {
      return reached.flatMap((span) =>
        overlapInTime(span.during, during)
          ? [{ ...span, during: { start: Math.max(span.during.start, during.start), end: Math.min(span.during.end, during.end) } }]
          : [],
      );
    }
  }
  return result;

  /**
   * The part of a time in which the movement of all matter is known that some frames lie on, or `null`. Physics
   * knows that of the matter that it finds now.
   */
  function knownLife(
    frames: readonly IAutoMovieResolvedFrame[],
    life: IAutoMovieMotionInterval,
  ): IAutoMovieMotionInterval | null {
    let { start, end } = life;
    const cut = (frame: IAutoMovieResolvedFrame): void => {
      if (frame.type === "derived" && !stays(frame)) frame.of.forEach(cut);
      if (frame.type !== "loose" || isOnFound(frame)) return;
      const known: IAutoMovieMotionInterval | null = knownOfLoose(
        timed,
        { runs },
        frame,
      );
      start = Math.max(start, known?.start ?? Infinity);
      end = Math.min(end, known?.end ?? -Infinity);
    };
    frames.forEach(cut);
    return start < end || (start === end && life.start === life.end)
      ? { start, end }
      : null;
  }
}

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;
type IOnLink = Pick<IAutoMovieResolvedFrameFixed, "body" | "link">;

/** Whether a frame is told by a movement of its own, whatever its inner frame does now. */
function stays({ rule }: IAutoMovieResolvedFrameDerived): boolean {
  return (
    rule.type === "held" || rule.type === "delayed" || rule.type === "base"
  );
}
