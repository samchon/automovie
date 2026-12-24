import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsNumberWriting } from "@automovie/kinematics";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { isOnLoose } from "./isOnLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { reachedSpans } from "./reachedSpans";
import { rigidFrame } from "./rigidFrame";
import { stagingFinding } from "./stagingFinding";
import { statementInterval } from "./statementInterval";
import { trackFrames } from "./trackFrames";

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

/**
 * Write the influences that reach some bodies as the services of physics take them.
 *
 * A frame on a link whose movement physics finds, or gets for itself, stays a frame on that link.
 * Any other frame gets its finished movement. An influence that reaches none of the bodies, or
 * that acts at another time, is not in the answer.
 *
 * @param props.pieces The finished movement.
 * @param props.bodies The bodies for which it is asked.
 * @param props.owns Whether physics knows the movement of a link of one of these.
 * @param props.finds Whether the finished movement does not tell where such a body is, because
 *   physics finds it now. Absent, it tells it of all.
 * @param props.tell Takes the findings, each at its statement.
 */
export function readLaws(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly bodies: readonly number[];
  readonly owns: (body: number, link: number) => boolean;
  readonly finds?: (body: number) => boolean;
  readonly interval: IAutoMovieMotionInterval;
  readonly tell: IPasses["tell"];
}): readonly ILaw[] {
  const { timed, pieces, bodies, owns, interval } = props;
  const { staging, schedule: { seconds } } = timed;
  return staging.statements.flatMap((resolved, statement): readonly ILaw[] => {
    const { statement: influence, frames, sets, moments } = resolved;
    if (influence.type !== "influence") return [];
    const { law } = influence;
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    // Its moment waits for something that never comes.
    if (!(whole.start <= whole.end)) return [];
    const tell = (finding: IPasses.IFinding): void => props.tell(placeFinding(staging, statement, finding));
    const omit = (value: string, reason: string, fix: string): readonly ILaw[] => {
      tell(stagingFinding({ kind: "uncalculated", segments: ["law"], value, expected: "An influence that is calculated as it is stated", reason, fix }));
      return [];
    };

    const carriers: readonly (IAutoMovieResolvedFrameFixed | null)[] = frames.map((frame) => {
      const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
      return carrier !== null && bodies.includes(carrier.body) && owns(carrier.body, carrier.link) ? carrier : null;
    });
    if (law.type === "force" || law.type === "impulse") {
      const at: IAutoMovieResolvedFrame = frames[0]!;
      if (carriers[0] === null) {
        const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(at);
        if (carrier !== null) {
          if (carrier.body === -1)
            tell(
              stagingFinding({
                kind: "unsupported",
                segments: ["law", "at"],
                value: law.type,
                expected: "A place on a body",
                reason: "The place at which it acts belongs to the world, which nothing moves. It has no effect.",
                fix: "Name a link or a site of the body that is pushed.",
              }),
            );
          return [];
        }
        // @todo A place that no single link carries, and one on the points of a loose part.
        if (!bodiesOfFrame(at).some((body) => bodies.includes(body))) return [];
        return omit(
          law.type,
          "The place at which it acts is carried by no single link, and the engine does not divide a push among several yet. The motion is played without it.",
          "Let it act on a link or a site, and state where in its axes.",
        );
      }
    } else if (law.type === "tie") {
      if (carriers.every((carrier) => carrier === null) && !frames.some((frame) => isOnLoose(frame) && bodiesOfFrame(frame).some((body) => bodies.includes(body))))
        return [];
      // @todo A way that is never longer than a length is a row of the solve and no force.
      if (law.stretch === null)
        return omit(
          law.type,
          "It cannot be stretched, so it is a bound on the way between its ends and no force, and the engine does not solve that bound yet. The motion is played without it.",
          "State how much it stretches, or hold the two ends to each other by a relation.",
        );
    }
    if (frames.some((frame) => rigidFrame(frame) === null && !isOnLoose(frame) && bodiesOfFrame(frame).some((body) => bodies.includes(body) && props.finds?.(body)))) {
      if ((law.type === "field" || law.type === "fluid") && !sets[0]!.parts.some(({ body }) => bodies.includes(body))) return [];
      // @todo A frame that is made of places on a body whose movement is being found.
      return omit(
        law.type,
        "One of its frames is made of places on a body that moves by itself, and the engine does not follow such a frame in a force yet. The motion is played without it.",
        "Name a link or a site of the body.",
      );
    }
    if (frames.some(isOnLoose)) {
      if (law.type !== "tie" && law.type !== "force" && law.type !== "impulse" && !sets[0]!.parts.some(({ body }) => bodies.includes(body))) return [];
      // @todo Frames on loose parts, by the places of their points at each step.
      return omit(
        law.type,
        "One of its frames lies on a part that moves by itself, and the engine does not follow such a frame in a force yet. The motion is played without it.",
        "Name a frame on a link.",
      );
    }

    const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, whole);
    if (life === null || (law.type === "impulse" && life.start > whole.start)) {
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
    const acts: IAutoMovieMotionInterval = law.type === "impulse" ? { start: life.start, end: life.start } : life;
    if (law.type === "impulse" ? acts.start < interval.start || interval.end < acts.start : !overlapInTime(acts, interval)) return [];
    const written: IAutoMovieMotionInterval = { start: Math.max(acts.start, interval.start), end: Math.min(acts.end, interval.end) };

    const spans: ReturnType<typeof reachedSpans> =
      law.type === "field" || law.type === "fluid"
        ? reachedSpans(timed, sets[0]!, law.on.only !== undefined, life).flatMap(({ on, only, during }) => {
            const own: readonly number[] = on.filter((body) => bodies.includes(body));
            const parts = only?.filter(({ body }) => bodies.includes(body));
            return own.length === 0 || parts?.length === 0 ? [] : [{ on: own, during, ...(parts === undefined ? {} : { only: parts }) }];
          })
        : [];
    if ((law.type === "field" || law.type === "fluid") && spans.length === 0) return [];

    const moving: readonly IAutoMovieResolvedFrame[] = frames.filter((_, index) => carriers[index] === null);
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> =
      moving.length === 0
        ? { success: true, value: [] }
        : trackFrames({ timed, pieces, frames: moving, within: null, interval: written, name: "The frame of an influence", tell });
    if (!tracks.success) {
      tracks.errors.forEach((error) => tell({ ...error, segments: ["law"] }));
      return [];
    }
    const frameOf = (index: number): IFrame => {
      const carrier: IAutoMovieResolvedFrameFixed | null = carriers[index]!;
      return carrier === null
        ? { type: "moves", move: tracks.value[moving.indexOf(frames[index]!)]! }
        : { type: "link", body: carrier.body, link: carrier.link, at: carrier.transform };
    };

    const scalar = law.type === "tie" ? law.length : law.type === "impulse" ? 1 : (law.size ?? 1);
    const curve: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write({
      scalar,
      // Both moments of its time stand before those of the keys.
      seconds: typeof scalar === "number" ? [] : Array.from(moments.subarray(2, 2 + scalar.keys.length), (moment) => seconds[moment]!),
      interval: written.start < written.end ? written : { start: written.start, end: written.start + 1 },
    });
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
    const base = { statement, during: life, size: scalar === 1 ? null : curve };
    switch (law.type) {
      case "force":
        return [{ ...base, type: "force", at: frameOf(0), in: frameOf(1), force: law.force, moment: law.moment ?? null }];
      case "impulse":
        return [{ ...base, type: "impulse", at: frameOf(0), in: frameOf(1), impulse: law.impulse, moment: law.moment ?? null }];
      case "field":
        return spans.map((span) => ({ ...base, ...span, type: "field", in: frameOf(0), even: law.even ?? null, central: law.central ?? 0 }));
      case "fluid": {
        const { bounded, density, viscosity, flow, shear, gusts } = law;
        return spans.map((span) => ({
          ...base,
          ...span,
          type: "fluid",
          surface: frameOf(0),
          bounded,
          density,
          viscosity,
          flow,
          ...(shear === undefined ? {} : { shear }),
          ...(gusts === undefined ? {} : { gusts }),
        }));
      }
      case "tie":
        return [
          {
            ...base,
            size: null,
            type: "tie",
            a: frameOf(0),
            b: frameOf(1),
            over: frames.slice(2).map((_, index) => frameOf(2 + index)),
            length: curve,
            stretch: law.stretch!,
            damping: law.damping ?? 0,
            breaks: law.breaks ?? null,
          },
        ];
    }
  });
}
