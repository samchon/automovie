import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { findingsOf } from "./findingsOf";
import { placeFinding } from "./placeFinding";
import { readPose } from "./readPose";
import { rigidFrame } from "./rigidFrame";
import { stagingFinding } from "./stagingFinding";
import { strikesOf } from "./strikesOf";
import { writeImpact } from "./writeImpact";

/**
 * Tell with which speed a strike has to arrive so that what it strikes leaves as it is stated.
 *
 * It follows from the pose at the contact, the masses behind it, what the striking body holds and
 * stands on, and never from the rates of its joints. Where the author states the arrival too, that one
 * counts and both statements are told. A new pose asks for a new speed.
 *
 * @param pieces The movement in which the struck body is finished.
 * @param pose The solved pose at the contact.
 * @param statement Number of the statement of the contact.
 * @param pushed What `pushOfStrike` has told of it.
 */
export function speedOfStrike(
  timed: ITimed,
  { pieces }: { readonly pieces: readonly IAutoMovieResolvedPieces[] },
  pose: IAutoMovieResolvedPose,
  statement: number,
  pushed: IPushed,
): IAutoMovieStagingResult<INeeded | null, INeeded | null> {
  const { passes, staging, schedule: { seconds } } = timed;
  const strike: IStrike | undefined = strikesOf(timed, statement).find(
    ({ kind }) => kind !== "end",
  );
  if (strike === undefined) return { success: true, value: null };
  const { a, b, second, response } = strike;
  if (isArrivalStated())
    return answerWith(null, [placeFinding(staging, statement, stagingFinding({
      kind: "conflict",
      segments: [],
      value: staging.bodies[b.body]!.id,
      expected: "One statement that tells the speed of an impact",
      reason: `The speed with which ${staging.bodies[a.body]?.id ?? "the end"} arrives at ${second} s is stated, and so is how ${staging.bodies[b.body]!.id} leaves. The stated arrival counts.`,
      fix: "Leave the speed of the strike open, or leave out how the struck body leaves.",
    }))]);

  // Of the struck body the speed counts too, and that of its finished movement is known.
  const struck: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: [b.body],
    second,
    side: "left",
  });
  if (!struck.success) return struck;
  const known: IAutoMovieResolvedPose.IBody | undefined = struck.value.bodies[0];
  const before: IAutoMovieResolvedPose = known === undefined
    ? pose
    : { bodies: [...pose.bodies.filter(({ body }) => body !== b.body), known] };
  const written: ReturnType<typeof writeImpact> = writeImpact(
    timed,
    pieces,
    before,
    [strike],
    [pushed.normal],
  );
  if (!written.success) return written;
  const { request } = written.value;
  const impact: ReturnType<typeof AutoMoviePhysicsImpact.resolve> = AutoMoviePhysicsImpact.resolve(
    {
      ...request,
      wanted: { touch: 0, linear: pushed.linear, angular: pushed.angular },
    },
  );
  const findings: readonly IPasses.IFinding[] = findingsOf(impact).map(
    (finding) => placeFinding(staging, statement, { ...finding, segments: [] }),
  );
  const velocity: IAutoMovieVector3 | null = impact.value?.needed ?? null;
  return answerWith(
    velocity && { velocity, along: response.friction === 0 ? request.touches[0]!.normal : null },
    findings,
  );

  /** Whether a goal states how fast the striking body moves at the contact. */
  function isArrivalStated(): boolean {
    return staging.statements.some(({ statement: goal, frames, from }) => {
      if (goal.type !== "goal" || seconds[from] !== second) return false;
      if (goal.aim.type === "frame")
        return goal.aim.velocity?.linear !== undefined && rigidFrame(frames[1]!)?.body === a.body;
      return goal.aim.type === "measure" && goal.aim.measure.type === "rate" && frames.some((
        frame,
      ) => rigidFrame(frame)?.body === a.body);
    });
  }
}

/** The speed with which a striking point has to arrive. */
interface INeeded {
  /** Metres per second in the world. */
  readonly velocity: IAutoMovieVector3;

  /** The normal when nothing but the speed along it counts, because the touch has no friction, else `null`. */
  readonly along: IAutoMovieVector3 | null;
}
