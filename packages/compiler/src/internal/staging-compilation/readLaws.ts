import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsInfluencePreparing,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { ILooseFollowed } from "./ILooseFollowed";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { bearersOfFrame } from "./bearersOfFrame";
import { doubtFrame } from "./doubtFrame";
import { followLoose } from "./followLoose";
import { frameMotion } from "./frameMotion";
import { framesOfLaw } from "./framesOfLaw";
import { isSameFrame } from "./isSameFrame";
import { knownOfLoose } from "./knownOfLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { listMatter } from "./listMatter";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { reachedSpans } from "./reachedSpans";
import { secondsWithin } from "./secondsWithin";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { statementInterval } from "./statementInterval";
import { trackFrames } from "./trackFrames";
import { writeSize } from "./writeSize";

/**
 * Write the influences that reach some bodies as the services of physics take them.
 *
 * Every frame is handed over by its rule, whatever carries it. A push on it acts at its origin, on
 * whoever bears it, and physics shares it among several by their weights. Only frames that give axes or a
 * place in a finished movement come with their curves. An influence that reaches none of the
 * bodies, or that acts at another time, is not in the answer.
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
 * @param props.tells Whether the laws tell where a rule names no single frame, which puts functions into the
 *   answer. Absent, they do not.
 * @param props.tell Takes the findings, each at its statement.
 */
export function readLaws(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly runs?: IMovement["runs"];
  readonly bodies: readonly number[];
  readonly owns: (body: number, link: number) => boolean;
  readonly finds?: (part: IPart) => boolean;
  readonly interval: IAutoMovieMotionInterval;
  readonly tells?: boolean;
  readonly tell: IPasses["tell"];
}): readonly ILaw[] {
  const { timed, pieces, runs = [], bodies, owns, interval } = props;
  const { finds = () => false } = props;
  const { staging, schedule: { seconds } } = timed;
  const carries = ({ body, link }: IOnLink): boolean =>
    bodies.includes(body) && owns(body, link);
  /** Whether a frame lies on points of matter whose movement is found now. */
  const isOnFound = (frame: IAutoMovieResolvedFrame): boolean => {
    if (frame.type === "loose")
      return finds({ body: frame.body, link: null, loose: staging.bodies[frame.body]!.rig.sites[frame.site]!.loose });
    return frame.type === "derived" && !stays(frame) && frame.of.some(isOnFound);
  };

  return staging.statements.flatMap((resolved, statement): readonly ILaw[] => {
    const { statement: influence, frames, sets } = resolved;
    if (influence.type !== "influence") return [];
    const { law } = influence;
    if (law.type === "tie" && law.stretch === null) return [];
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    // Its moment waits for something that never comes.
    if (!(whole.start <= whole.end)) return [];
    const tell = (finding: IPasses.IFinding): void => props.tell(placeFinding(staging, statement, finding));

    /** The bodies of a common mass with what they carry over some seconds, by the spans in which these stay the same. */
    const groupsOf = (named: Int32Array, during: IAutoMovieMotionInterval): ReturnType<typeof reachedSpans> =>
      reachedSpans(
        timed,
        { parts: Array.from(named, (body) => ({ body, links: new Int32Array(0), solids: new Int32Array(0) })), carried: true },
        false,
        during,
      );
    const groupIn = (during: IAutoMovieMotionInterval) => (named: Int32Array): readonly number[] => [
      ...new Set([...named, ...groupsOf(named, during).flatMap(({ on }) => on)]),
    ];
    const bearers = (frame: IAutoMovieResolvedFrame): ReturnType<typeof bearersOfFrame> => bearersOfFrame(frame, groupIn(whole));
    /** Whether a push on a frame reaches one of the bodies. */
    const isBorne = (frame: IAutoMovieResolvedFrame): boolean =>
      isOnFound(frame) ||
      bearers(frame).some(({ body, link }) =>
        link !== "matter" && bodies.includes(body) && (link === "any" ? staging.bodies[body]!.rig.links.some((_, one) => owns(body, one)) : owns(body, link)),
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
        return [];
      }
      if (!isBorne(frames[0]!)) return [];
    } else if (law.type === "tie" ? !frames.some(isBorne) : !sets[0]!.carried && !sets[0]!.parts.some(({ body }) => bodies.includes(body)))
      return [];

    const exists: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, whole);
    if (exists === null || (law.type === "impulse" && exists.start > whole.start)) {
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
      return [];
    }
    if (frames.some(isOnFound)) {
      if ((law.type === "field" || law.type === "fluid") && reachedSpans(timed, sets[0]!, law.on.only !== undefined, exists).every(({ on }) => !on.some((body) => bodies.includes(body))))
        return [];
      // @todo It waits for a frame in the laws of physics that lies on the points of a loose part. Then
      // the points with their weights are handed over, and physics reads them at each step.
      tell(
        stagingFinding({
          kind: "uncalculated",
          segments: ["law"],
          value: law.type,
          expected: "An influence that is calculated as it is stated",
          reason: "One of its frames lies on a part that moves by itself, and the engine does not follow such a frame in a force yet. The motion is played without it.",
          fix: "Name a frame on a link.",
        }),
      );
      return [];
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
          reason: `One of its frames lies on a loose part that comes to its movement behind the bodies of this influence. From ${life === null ? exists.start : life.end} s on they are played without it.`,
          fix: "Name a frame on a link, or let the bodies follow the part.",
        }),
      );
    if (life === null || (law.type === "impulse" && life.start > exists.start)) return [];

    const acts: IAutoMovieMotionInterval = law.type === "impulse" ? { start: life.start, end: life.start } : life;
    if (
      law.type === "impulse" ? acts.start < interval.start || interval.end < acts.start : !overlapInTime(acts, interval)
    )
      return [];
    const reached: ReturnType<typeof reachedSpans> =
      law.type === "field" || law.type === "fluid"
        ? reachedSpans(timed, sets[0]!, law.on.only !== undefined, acts).flatMap((
          { on, only, during },
        ) => {
            const own: readonly number[] = on.filter((body) => bodies.includes(body));
            const parts = only?.filter(({ body }) => bodies.includes(body));
            return own.length === 0 || parts?.length === 0 ? [] : [{ on: own, during, ...(parts === undefined ? {} : { only: parts }) }];
          })
        : [];
    if ((law.type === "field" || law.type === "fluid") && reached.length === 0)
      return [];

    /** Where its frames on loose parts are in the finished movement. */
    const matter: ReturnType<typeof followLoose> = followLoose(timed, { pieces, masses: [], runs }, frames.flatMap(listMatter));
    if (!matter.success) {
      matter.errors.forEach((error) => tell({ ...error, segments: ["law"] }));
      return [];
    }
    const loose: ILooseFollowed = matter.value;
    /** Doubts that are told already. Each is told once, where it comes first. */
    const doubts: Set<string> = new Set();
    const borders: readonly number[] = secondsWithin(
      acts,
      frames.flatMap(massesOf).flatMap((named) => groupsOf(named, acts).map(({ during }) => during.start)),
    );
    const periods: readonly IAutoMovieMotionInterval[] = borders.length === 1
      ? [acts]
      : borders.slice(1).map((end, index) => ({ start: borders[index]!, end }));
    return periods.flatMap((during): readonly ILaw[] => {
      if (during !== acts && !overlapInTime(during, interval)) return [];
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
        return [];
      }
      const base = { statement, during, size: scalar === 1 ? null : curve };
      const known: { readonly frame: IAutoMovieResolvedFrame; readonly move: IRootCurves | null }[] = [];
      const { place, bear }: ReturnType<typeof framesOfLaw> = framesOfLaw({
        staging,
        carries,
        finds: ({ body, link }) => finds({ body, link, loose: null }),
        groupOf: groupIn(during),
        track: (frame) => {
          const same = known.find((one) => isSameFrame(one.frame, frame));
          if (same !== undefined) return same.move;
          const move: IRootCurves | null = track(frame, written);
          known.push({ frame, move });
          return move;
        },
        ...(props.tells
          ? {
              undecided: (second, doubt) => {
                if (doubts.has(doubt)) return;
                doubts.add(doubt);
                tell(doubtFrame(second, doubt));
              },
            }
          : {}),
      });
      switch (law.type) {
        case "force":
        case "impulse": {
          const [at, axes]: readonly [IFrame | null, IFrame | null] = [bear(frames[0]!), place(frames[1]!)];
          if (at === null || axes === null) return [];
          const push = { ...base, at, in: axes, moment: law.moment ?? null };
          return [law.type === "force" ? { ...push, type: "force", force: law.force } : { ...push, type: "impulse", impulse: law.impulse }];
        }
        case "field": {
          const axes: IFrame | null = place(frames[0]!);
          return axes === null
            ? []
            : spansIn(during).map((span) => ({ ...base, ...span, type: "field", in: axes, even: law.even ?? null, central: law.central ?? 0 }));
        }
        case "fluid": {
          const surface: IFrame | null = place(frames[0]!);
          if (surface === null) return [];
          const { bounded, waves, density, viscosity, flow, shear, gusts } = law;
          return spansIn(during).map((span) => ({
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
          }));
        }
        case "tie": {
          const [a, b, ...over] = frames.map(bear);
          if (!a || !b || over.includes(null)) return [];
          return [
            {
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
            },
          ];
        }
      }
    });

    /** What a field or a fluid reaches in a part of its time. */
    function spansIn(during: IAutoMovieMotionInterval): typeof reached {
      return reached.flatMap((span) =>
        overlapInTime(span.during, during)
          ? [{ ...span, during: { start: Math.max(span.during.start, during.start), end: Math.min(span.during.end, during.end) } }]
          : [],
      );
    }

    /** The finished movement of a frame, or `null`, which is told. */
    function track(frame: IAutoMovieResolvedFrame, over: IAutoMovieMotionInterval): IRootCurves | null {
      const tellTrack = (finding: IPasses.IFinding): void => tell({ ...finding, segments: ["law"] });
      // What stands at a second that is only being found now is read where the finding begins.
      const [inner] = frame.type === "derived" && frame.rule.type === "held" && seconds[frame.moment]! > interval.start ? frame.of : [];
      if (inner !== undefined && isFound(inner)) {
        const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [inner], interval.start, "left", loose.placeAt);
        if (!placed.success) {
          placed.errors.forEach(tellTrack);
          return null;
        }
        tell(
          stagingFinding({
            kind: "uncalculated",
            severity: "warning",
            segments: ["law"],
            value: interval.start,
            expected: "A place at a second that is known before",
            reason: `One of its frames stays where something is later, and the movement of that is found with this influence. Its place at ${interval.start} s is taken.`,
            fix: "Name an earlier moment, or a frame that something else leads.",
          }),
        );
        const { position: { x, y, z }, rotation } = placed.value[0]!.at;
        return { place: standCurve("place", [x, y, z], over), attitude: standCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], over) };
      }
      const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
        timed, pieces, frames: [frame], within: null, interval: over, loose, name: "The frame of an influence", tell,
      });
      if (tracks.success) return tracks.value[0]!;
      tracks.errors.forEach(tellTrack);
      return null;
    }
  });

  /** Whether something that is found now places a frame. */
  function isFound(frame: IAutoMovieResolvedFrame): boolean {
    if (frame.type === "loose") return isOnFound(frame);
    if (frame.type === "fixed") return frame.body !== -1 && finds({ body: frame.body, link: frame.link, loose: null });
    return frame.of.some(isFound) || Array.from(frame.bodies).some((body) => finds({ body, link: null, loose: null }));
  }

  /** The part of a time in which the movement of all matter is known that some frames lie on, or `null`. */
  function knownLife(frames: readonly IAutoMovieResolvedFrame[], life: IAutoMovieMotionInterval): IAutoMovieMotionInterval | null {
    let { start, end } = life;
    const cut = (frame: IAutoMovieResolvedFrame): void => {
      if (frame.type === "derived" && !stays(frame)) frame.of.forEach(cut);
      if (frame.type !== "loose") return;
      const known: IAutoMovieMotionInterval | null = knownOfLoose(timed, { runs }, frame);
      start = Math.max(start, known?.start ?? Infinity);
      end = Math.min(end, known?.end ?? -Infinity);
    };
    frames.forEach(cut);
    return start < end || (start === end && life.start === life.end) ? { start, end } : null;
  }
}

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;
type IOnLink = Pick<IAutoMovieResolvedFrameFixed, "body" | "link">;

/** Whether a frame is told by a movement of its own, whatever its inner frame does now. */
function stays({ rule }: IAutoMovieResolvedFrameDerived): boolean {
  return rule.type === "held" || rule.type === "base";
}

/** The bodies of each common mass on which a frame hangs. */
function massesOf(frame: IAutoMovieResolvedFrame): readonly Int32Array[] {
  if (frame.type !== "derived" || stays(frame)) return [];
  return [...(frame.rule.type === "mass" ? [frame.bodies] : []), ...frame.of.flatMap(massesOf)];
}
