import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { divideLoad } from "./divideLoad";
import { divideWrench } from "./divideWrench";
import { followsFrame } from "./followsFrame";
import { framesOfLaw } from "./framesOfLaw";
import { isOnLoose } from "./isOnLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { movesFrame } from "./movesFrame";
import { movesIn } from "./movesIn";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { reachedSpans } from "./reachedSpans";
import { rigidFrame } from "./rigidFrame";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { statementInterval } from "./statementInterval";
import { trackFrames } from "./trackFrames";
import { writeSize } from "./writeSize";

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UNITS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Write the influences that reach some bodies as the services of physics take them.
 *
 * A frame on a link whose movement physics finds, or gets for itself, stays a frame on that link. One that
 * is made of places on such links is handed over as made of them where physics finds their movement, and
 * for a tie always, so that its pull reaches them. Any other frame gets its finished movement. An influence
 * that reaches none of the bodies, or that acts at another time, is not in the answer.
 *
 * A push at a place that several links make together in a finished movement is divided among these by its
 * work, so one statement may give several laws.
 *
 * @param props.pieces The finished movement.
 * @param props.bodies The bodies for which it is asked.
 * @param props.owns Whether physics knows the movement of a link of one of these.
 * @param props.finds Whether the finished movement does not tell where such a body is, because
 *   physics finds it now. Absent, it tells it of all.
 * @param props.guess Takes the number of a statement with a frame that physics cannot follow in what it finds.
 *   The finished movement is then taken as a first guess of it. Absent, such an influence is left out and told.
 * @param props.tell Takes the findings, each at its statement.
 */
export function readLaws(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly bodies: readonly number[];
  readonly owns: (body: number, link: number) => boolean;
  readonly finds?: (body: number) => boolean;
  readonly guess?: (statement: number) => void;
  readonly interval: IAutoMovieMotionInterval;
  readonly tell: IPasses["tell"];
}): readonly ILaw[] {
  const { timed, pieces, bodies, owns, interval } = props;
  const { staging, schedule: { seconds } } = timed;
  const carries = (
    { body, link }: Pick<IAutoMovieResolvedFrameFixed, "body" | "link">,
  ): boolean => bodies.includes(body) &&
    owns(body, link);
  /** Whether a link that physics knows, or the mass of one of these bodies, takes part in a frame. */
  const isOn = (frame: IAutoMovieResolvedFrame): boolean => {
    if (frame.type === "fixed") return carries(frame);
    return frame.type === "derived" &&
      (frame.of.some(isOn) ||
      Array.from(frame.bodies).some((
      body,
    ) => bodies.includes(body)));
  };
  /** Whether the finished movement does not tell where a frame that is made of others is. */
  const isUnknown = (frame: IAutoMovieResolvedFrame): boolean => {
    const { finds } = props;
    if (
      finds === undefined ||
      frame.type !== "derived" ||
      rigidFrame(frame) !== null
    )
      return false;
    return Array.from(frame.bodies).some((body) => bodies.includes(body) && finds(body)) || frame.of.some((
      one,
    ) => {
      const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(one);
      return rigid === null ? isUnknown(one) : carries(rigid);
    });
  };
  return staging.statements.flatMap((resolved, statement): readonly ILaw[] => {
    const { statement: influence, frames, sets } = resolved;
    if (influence.type !== "influence") return [];
    const { law } = influence;
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    // Its moment waits for something that never comes.
    if (!(whole.start <= whole.end)) return [];
    const tell = (finding: IPasses.IFinding): void => props.tell(placeFinding(staging, statement, finding));
    const omit = (
      value: string,
      reason: string,
      fix: string,
    ): readonly ILaw[] => {
      tell(stagingFinding({ kind: "uncalculated", segments: ["law"], value, expected: "An influence that is calculated as it is stated", reason, fix }));
      return [];
    };

    const carriers: readonly (IAutoMovieResolvedFrameFixed | null)[] = frames.map((
      frame,
    ) => {
      const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
      return carrier !== null && carries(carrier) ? carrier : null;
    });
    const tellGround = (): readonly ILaw[] => {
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
    };
    if (law.type === "force" || law.type === "impulse") {
      const at: IAutoMovieResolvedFrame = frames[0]!;
      if (carriers[0] === null) {
        const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(at);
        if (carrier !== null) return carrier.body === -1 ? tellGround() : [];
        if (!bodiesOfFrame(at).some((body) => bodies.includes(body))) return [];
      }
    } else if (law.type === "tie") {
      if (
        !frames.some((frame) => isOn(frame) || (isOnLoose(frame) && bodiesOfFrame(frame).some((
        body,
      ) => bodies.includes(body))))
      )
        return [];
      if (law.stretch === null) {
        // A run of loose things keeps the way as short as it is stated, as long as something on it moves by itself.
        const within: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, whole);
        const spans: readonly IAutoMovieMotionInterval[] = timed.requests.flatMap((
          { members },
        ) =>
          members.filter((member) => frames.some((frame) => movesFrame(staging, frame, movesIn(staging, [member])))).map((
            { from, to },
          ) => ({ start: seconds[from]!, end: seconds[to]! })));
        if (within !== null && isCovered(within, spans)) return [];
        // @todo It waits for a bound on the way between two frames in the solve of the mass. Then what leads
        // is kept within it as well, and its pull is one of the loads that this solve finds.
        return omit(
          law.type,
          "It cannot be stretched, so it is a bound on the way between its ends and no force. The engine keeps that bound only while something on it moves by itself, and here each of its ends is led for a time. The motion is played without it then.",
          "State how much it stretches, or hold the two ends to each other by a relation.",
        );
      }
    }
    /** Whether physics follows each frame that is made of others, in what it finds. */
    const follows: boolean[] = frames.map((frame) => isUnknown(frame) && followsFrame(frame, isUnknown));
    if (
      !frames.some(isOnLoose) && frames.some((frame, index) => isUnknown(frame) && !follows[index]!)
    ) {
      if (
        (law.type === "field" || law.type === "fluid") && !sets[0]!.parts.some((
        { body },
      ) => bodies.includes(body))
      )
        return [];
      // @todo It waits for frames of other rules in the laws of physics: one that points at a place, that lies on
      // what is below, that follows the mass of a body, that stays where it was at a moment, or that is drawn
      // beside. Then the frame is handed over with its rule, and physics reads it in the state that it has just found.
      if (props.guess === undefined)
        return omit(
          law.type,
          "The rule of one of its frames follows a body that moves by itself, and the engine follows only places beside and between links in a force there. The motion is played without it.",
          "Name a link, a site or a frame between some of these.",
        );
      props.guess(statement);
    }
    if (frames.some(isOnLoose)) {
      if (
        law.type !== "tie" && law.type !== "force" && law.type !== "impulse" && !sets[0]!.parts.some((
        { body },
      ) => bodies.includes(body))
      )
        return [];
      // @todo It waits for a frame in the laws of physics that lies on the points of a loose part. Then
      // the points with their weights are handed over, and physics reads them at each step.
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
    if (
      law.type === "impulse" ? acts.start < interval.start || interval.end < acts.start : !overlapInTime(acts, interval)
    )
      return [];
    const written: IAutoMovieMotionInterval = { start: Math.max(acts.start, interval.start), end: Math.min(acts.end, interval.end) };

    const spans: ReturnType<typeof reachedSpans> =
      law.type === "field" || law.type === "fluid"
        ? reachedSpans(timed, sets[0]!, law.on.only !== undefined, life).flatMap((
          { on, only, during },
        ) => {
            const own: readonly number[] = on.filter((body) => bodies.includes(body));
            const parts = only?.filter(({ body }) => bodies.includes(body));
            return own.length === 0 || parts?.length === 0 ? [] : [{ on: own, during, ...(parts === undefined ? {} : { only: parts }) }];
          })
        : [];
    if ((law.type === "field" || law.type === "fluid") && spans.length === 0)
      return [];

    const isDivided: boolean = (law.type === "force" || law.type === "impulse") && carriers[0] === null && !follows[0]!;
    // What it pushes is led then, and its share there belongs to the finished movement.
    if (isDivided && props.guess === undefined && isUnknown(frames[1]!))
      return [];
    if (law.type === "tie" && props.finds === undefined)
      for (const [index, frame] of frames.entries()) {
        if (carriers[index] !== null || !isOn(frame)) continue;
        follows[index] = followsFrame(frame, isOn);
        if (follows[index]) continue;
        // @todo It waits for the share that a frame of another rule hands on to what it is read from, as
        // `divideWrench` finds it for a force. Then the pull is divided by it.
        tell(stagingFinding({
          kind: "uncalculated", segments: ["law", ...(index === 0 ? ["a"] : index === 1 ? ["b"] : ["over", index - 2])], value: frame.type === "derived" ? frame.rule.type : frame.type,
          expected: "A place on links, or beside or between them",
          reason: "The rule of this frame reads several things, and the engine does not divide the pull of a tie among these yet. The tie pulls at its other places, and nothing bears its pull here.",
          fix: "Name a link, a site or a frame between some of these.",
        }));
      }
    const handed: ReturnType<typeof framesOfLaw> = framesOfLaw(isDivided ? [] : frames, carries, follows);
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> =
      handed.moving.length === 0
        ? { success: true, value: [] }
        : trackFrames({ timed, pieces, frames: handed.moving, within: null, interval: written, name: "The frame of an influence", tell });
    if (!tracks.success) {
      tracks.errors.forEach((error) => tell({ ...error, segments: ["law"] }));
      return [];
    }
    const own: readonly IFrame[] = handed.write(tracks.value);
    const frameOf = (index: number): IFrame => own[index]!;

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
    const base = { statement, during: life, size: scalar === 1 ? null : curve };
    if (isDivided && (law.type === "force" || law.type === "impulse")) {
      const [way, moment]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [law.type === "force" ? law.force : law.impulse, law.moment ?? ZERO];
      const wrenchOf = (
        second: number,
        side: AutoMovieCompilerSide,
        axes: IAutoMovieRigidTransform,
      ): readonly number[] => {
        const size: Float64Array = new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, size);
        return [way, moment].flatMap((one) => {
          const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(axes.rotation, one);
          return [size[0]! * x, size[0]! * y, size[0]! * z];
        });
      };
      const world: IFrame = {
        type: "moves", move: { place: standCurve("place", [0, 0, 0], written), attitude: standCurve("attitude", [0, 0, 0, 1], written) },
      };
      const onLink = (body: number, link: number): IFrame => ({ type: "link", body, link, at: WORLD.at });
      const asked = { timed, pieces, frame: frames[0]!, axes: frames[1]! };
      if (law.type === "impulse") {
        const shares: ReturnType<typeof divideWrench> = divideWrench({ ...asked, second: life.start, side: "left", wrenchOf: (
          _,
          axes,
        ) => wrenchOf(life.start, "left", axes) });
        if (!shares.success) {
          shares.errors.forEach((error) => tell({ ...error, segments: ["law"] }));
          return [];
        }
        const reached = shares.value.filter(({ values }) => values.some((
          value,
        ) => value !== 0));
        if (reached.length === 0) return tellGround();
        return reached.filter(carries).map((
          { body, link, values: [x, y, z, u, v, w] },
        ): ILaw => ({
          ...base, size: null, type: "impulse", at: onLink(body, link), in: world, impulse: { x: x!, y: y!, z: z! }, moment: { x: u!, y: v!, z: w! },
        }));
      }
      const loads: ReturnType<typeof divideLoad> = divideLoad({
        ...asked, interval: written, bends: curve.times, name: "A force that several links share", tell, wrenchOf: (
          second,
          side,
          _,
          axes,
        ) => wrenchOf(second, side, axes),
      });
      if (!loads.success) {
        loads.errors.forEach((error) => tell({ ...error, segments: ["law"] }));
        return [];
      }
      if (loads.value.length === 0) return tellGround();
      return loads.value.filter(carries).flatMap((
        { body, link, force, moment: turning },
      ) =>
        [force, turning].flatMap((one, row) =>
          UNITS.flatMap((unit, axis): readonly ILaw[] => {
            const size: IAutoMovieStagedCurve = columnOf(one, axis);
            if (size.coefficients.every((value) => value === 0)) return [];
            return [{ ...base, size, type: "force", at: onLink(body, link), in: world, force: row === 0 ? unit : ZERO, moment: row === 0 ? null : unit }];
          }),
        ),
      );
    }
    switch (law.type) {
      case "force":
        return [{ ...base, type: "force", at: frameOf(0), in: frameOf(1), force: law.force, moment: law.moment ?? null }];
      case "impulse":
        return [{ ...base, type: "impulse", at: frameOf(0), in: frameOf(1), impulse: law.impulse, moment: law.moment ?? null }];
      case "field":
        return spans.map((span) => ({ ...base, ...span, type: "field", in: frameOf(0), even: law.even ?? null, central: law.central ?? 0 }));
      case "fluid": {
        const { bounded, waves, density, viscosity, flow, shear, gusts } = law;
        return spans.map((span) => ({
          ...base,
          ...span,
          type: "fluid",
          surface: frameOf(0),
          bounded,
          density,
          viscosity,
          flow,
          ...(waves === undefined ? {} : { waves }),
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

/** One component of a curve as a curve of its own. */
function columnOf(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  component: number,
): IAutoMovieStagedCurve {
  return {
    kind: "scalar",
    width: 1,
    times,
    coefficients: coefficients.filter(
      (_, index) => Math.floor(index / 4) % width === component,
    ),
  };
}

/** Whether some spans leave no time of an interval out. */
function isCovered(
  { start, end }: IAutoMovieMotionInterval,
  spans: readonly IAutoMovieMotionInterval[],
): boolean {
  let reached: number = start;
  for (const span of [...spans].sort((a, b) => a.start - b.start))
    if (
    span.start <=
    reached
  )
    reached = Math.max(reached, span.end);
  return spans.some((span) => span.start <= start) && reached >= end;
}
