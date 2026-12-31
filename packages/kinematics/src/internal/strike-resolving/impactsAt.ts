import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import { prepareGapReader } from "../contact-resting/prepareGapReader";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import type { IStop } from "../joint-keeping/IStop";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "../mass-leading/IMassState";
import { joinMasses } from "../mass-leading/joinMasses";
import { sweepMasses } from "../mass-leading/sweepMasses";
import { findPieces } from "../pose-joining/findPieces";
import { arrivesAt } from "../target-solving/arrivesAt";
import type { IImpactBody } from "./IImpactBody";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import { followDeparture } from "./followDeparture";
import { impactGroup } from "./impactGroup";
import { placeImpact } from "./placeImpact";
import { pushOfStrike } from "./pushOfStrike";
import { writeImpact } from "./writeImpact";

/**
 * Resolve the impacts of one second with the speeds that the bodies have in a movement.
 *
 * A strike whose end does not get to its target meets nothing. How far it misses is told where its
 * pose is judged. A struck body whose departure is stated gains what it needs for that, whatever the
 * strike gives. The difference of its speed and of its turning is told as a warning, because nothing
 * stated is missed.
 *
 * @param pieces The movement. What comes before the second counts.
 * @param strikes All that is declared for that second, at least one.
 * @param solved Bodies whose places and speeds just before the second are solved already. The movement gives any other.
 */
export function impactsAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  strikes: readonly IStrike[],
  solved?: IAutoMovieResolvedPose,
): IAutoMovieStagingResult<IImpacts, IImpacts> {
  const { passes, staging } = timed;
  const { second } = strikes[0]!;
  const findings: IPasses.IFinding[] = [];
  const wanted = new Map<number, IPushed | null>();
  const launches = new Map<number, IStrike>();
  const pushedBodies = new Set<number>();
  const near: IStrike[] = [];
  let reader: ReturnType<typeof prepareGapReader> | undefined;
  const gap: ReturnType<typeof prepareGapReader> = (
    ...args: Parameters<ReturnType<typeof prepareGapReader>>
  ): ReturnType<ReturnType<typeof prepareGapReader>> =>
    (reader ??= prepareGapReader(timed, pieces))(...args);
  for (const strike of strikes) {
    const arrival: ReturnType<typeof arrivesAt> = arrivesAt(
      timed,
      pieces,
      strike,
      gap,
      solved,
    );
    if (arrival !== null) near.push(arrival.strike);
  }
  for (const strike of near) {
    if (
      strike.kind === "end" ||
      strike.kind === "touch" ||
      !strike.answers[1] ||
      wanted.has(strike.b.body)
    )
      continue;
    const pushed: ReturnType<typeof pushOfStrike> = pushOfStrike(
      timed,
      { pieces },
      strike,
    );
    findings.push(...findingsOf(pushed));
    wanted.set(strike.b.body, pushed.value);
  }
  const met: IMet[] = [];
  const gains: IStop[] = [];
  const turnings: Map<number, IAutoMovieVector3> = new Map();
  const changed: Map<number, ReadonlyMap<number, number>> = new Map();
  const result: IImpacts = { met, gains, turnings, changed };
  const departures: Map<number, IStop> = new Map();
  // Where no strike gets to its target nothing is pushed.
  const [first] = near;
  if (first !== undefined) {
    const group = impactGroup(timed, near);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readBefore(
      group.reached,
    );
    if (!pose.success) return { ...pose, value: result };
    const written: ReturnType<typeof writeImpact> = writeImpact(
      timed,
      pieces,
      pose.value,
      near,
      near.map((strike) =>
        strike.kind !== "touch" && strike.answers[1]
          ? (wanted.get(strike.b.body)?.normal ?? null)
          : null,
      ),
      group,
    );
    if (!written.success) return { ...written, value: result };
    const { request, bodies, touches, parts } = written.value;
    const impact: ReturnType<typeof AutoMoviePhysicsImpact.resolve> = AutoMoviePhysicsImpact.resolve(
      request,
    );
    const { statement } = first;
    // These also name what the sweeps in `gainOf` assume, because both weigh the same bodies.
    findings.push(...findingsOf(written));
    findings.push(
      ...near.flatMap((strike) => strike.findings.map((finding) => placeFinding(staging, strike.statement, finding))),
    );
    findings.push(
      ...findingsOf(impact).map((finding) => placeImpact(staging, request, statement, finding)),
    );
    if (impact.value) {
      for (const [index, strike] of near.entries()) {
        const one: IMet | null = metBy(
          strike,
          request,
          impact.value,
          touches[index]!,
          parts[index]!,
        );
        if (one === null) continue;
        met.push(one);
        const { body } = strike.b;
        const asked = wanted.get(body);
        if (!asked || !strike.answers[1] || strike.kind === "touch" ||
          strike.kind === "end" || launches.has(body)) continue;
        launches.set(body, strike);
        if (asked.angular !== null) turnings.set(body, asked.angular);
        if (asked.tolerance === null) continue;
        departures.set(body, {
          statement: strike.statement,
          body,
          second,
          coordinates: new Int32Array(0),
          at: asked.at,
          impulse: asked.push,
          moment: { x: 0, y: 0, z: 0 },
        });
      }
      // A held joint may receive a reaction without being named by a
      // strike. Do not reconstruct rates on an unrelated, unpushed rig.
      const remember = (
        { a, b }: Pick<AutoMoviePhysicsImpact.ITouch, "a" | "b">,
      ): void => {
        for (const side of [a, b])
          if (side.answers && side.body >= 0)
            pushedBodies.add(bodies[side.body]!.pose.body);
      };
      const rememberAll = (
        { touches: met, joins }: AutoMoviePhysicsImpact.IProps,
        pushed: AutoMoviePhysicsImpact.IImpact,
      ): void => {
        for (const [index, { impulse }] of pushed.touches.entries())
          if (impulse.x !== 0 || impulse.y !== 0 || impulse.z !== 0)
            remember(met[index]!);
        for (const [index, amounts] of pushed.joins.entries())
          if (amounts.some((amount) => amount !== 0)) remember(joins[index]!);
      };
      rememberAll(request, impact.value);
      let behind: AutoMoviePhysicsImpact.IImpact = impact.value;
      if (departures.size > 0) {
        const followed: ReturnType<typeof followDeparture> = followDeparture(
          timed,
          request,
          bodies,
          impact.value,
          new Map([...departures.keys()].map((body) => [body, wanted.get(body)!])),
        );
        if (!followed.success) return { ...followed, value: result };
        if (followed.value !== null) {
          const { request: again, impact: after, findings: told } = followed.value;
          rememberAll(again, after);
          behind = after;
          // `answerWith` leaves out only what the first impact has told in the same words.
          findings.push(...told.map((finding) => placeImpact(staging, again, statement, finding)));
        }
      }
      for (const [index, one] of bodies.entries()) {
        const gain: IAutoMovieStagingResult<IStop | null> = gainOf(
          one,
          behind.bodies[index]!,
          first,
        );
        if (!gain.success) return { ...gain, value: result };
        if (gain.value !== null) gains.push(gain.value);
      }
    }
  }
  for (const gain of departures.values())
    if (gain.impulse.x !== 0 || gain.impulse.y !== 0 || gain.impulse.z !== 0)
      gains.push(gain);
  return answerWith(result, findings);

  /** The state just before. A body that begins there has only that behind it. */
  function readBefore(
    reached: ReadonlySet<number>,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
    const asked = [...reached].sort((a, b) => a - b);
    const framePieces = findPieces.reader(pieces);
    const known: IAutoMovieResolvedPose["bodies"] = solved?.bodies.filter(({ body }) => reached.has(body)) ?? [];
    const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      framePieces,
      bodies: known.length === 0 ? asked : asked.filter((body) => !known.some((one) => one.body === body)),
      second,
      side: "left",
    });
    if (!read.success) return read;
    const left = known.length === 0
      ? read
      : { ...read, value: { bodies: [...known, ...read.value.bodies].sort((a, b) => a.body - b.body) } };
    if (left.value.bodies.length === asked.length) return left;
    const found = new Set(left.value.bodies.map(({ body }) => body));
    const others = asked.filter((body) => !found.has(body));
    const right: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      framePieces,
      bodies: others,
      second,
      side: "right",
    });
    return right.success
      ? {
          success: true,
          value: {
            bodies: [...left.value.bodies, ...right.value.bodies].sort(
              (a, b) => a.body - b.body,
            ),
          },
        }
      : right;
  }

  function metBy(
    strike: IStrike,
    { touches, joins }: Pick<AutoMoviePhysicsImpact.IProps, "touches" | "joins">,
    impact: AutoMoviePhysicsImpact.IImpact,
    touch: number,
    part: number,
  ): IMet | null {
    if (part !== -1) {
      const { point, rows } = joins[part]!;
      const normal: IAutoMovieVector3 = {
        x: rows[3]!,
        y: rows[4]!,
        z: rows[5]!,
      };
      return {
        strike,
        point,
        normal,
        impulse: AutoMovieGeometryVector3.scale(normal, impact.joins[part]![0]!),
        speed: 0,
      };
    }
    const { point, normal } = touches[touch]!;
    const { impulse, speed } = impact.touches[touch]!;
    // A meeting without a speed is no impact.
    if (speed <= 0) return null;
    return {
      strike,
      point,
      normal,
      impulse: strike.answers.includes(true) ? impulse : null,
      speed,
    };
  }

  /**
   * Tell how far a strike is from the stated departure.
   *
   * @param turning How the struck body turns behind the impact, degrees per second, or `null` when it goes on as it was.
   */
  function compare(
    { statement, b }: IStrike,
    { push, mass, tolerance: most, angular, turnTolerance, travelGoal, turnGoal }: IPushed,
    impulse: IAutoMovieVector3 | null,
    turning: IAutoMovieVector3 | null,
  ): void {
    const { id } = staging.bodies[b.body]!;
    const named = (goal: number | undefined): string => goal === undefined
      ? ""
      : ` for ${staging.statements[goal]!.address.path.join("/")}`;
    const turns: number = angular === null || turning === null
      ? 0
      : AutoMovieGeometryVector3.distance(angular, turning);
    if (turns > turnTolerance)
      findings.push(placeFinding(staging, turnGoal ?? statement, stagingFinding({
        kind: "missed",
        severity: "warning",
        segments: [],
        value: turns,
        expected: `A push that lets ${id} turn as it is stated, within ${turnTolerance} deg/s${named(turnGoal)}`,
        reason: `The strike at ${second} s would let ${id} leave with a turning that is ${turns.toPrecision(3)} deg/s away from the stated one. It leaves as stated.`,
        fix: "Let the strike meet it elsewhere or along another direction, or state another turning.",
      })));
    if (most === null) return;
    const missed: number = AutoMovieGeometryVector3.distance(push, impulse ?? { x: 0, y: 0, z: 0 }) /
      mass;
    if (missed <= most) return;
    findings.push(placeFinding(staging, travelGoal ?? statement, stagingFinding({
      kind: "missed",
      severity: "warning",
      segments: [],
      value: missed,
      expected: `A push that lets ${id} leave as it is stated, within ${most} m/s${named(travelGoal)}`,
      reason: `The strike at ${second} s would let ${id} leave with a speed that is ${missed.toPrecision(3)} m/s away from the stated one. It leaves as stated.`,
      fix: "Let the strike arrive with another speed, or state another departure.",
    })));
  }

  /** What a body gains, or `null` for one that nothing changes. One that no strike names gets its gain from the first. */
  function gainOf(
    { pose, joints, body: { freedoms } }: IImpactBody,
    after: AutoMoviePhysicsImpact.IAfter,
    first: IStrike,
  ): IAutoMovieStagingResult<IStop | null> {
    const { body } = pose;
    const fixed: boolean = staging.bodies[body]!.fixed;
    if (fixed && (joints.length === 0 || !pushedBodies.has(body)))
      return { success: true, value: null };
    const rates: Float64Array = pose.rates.slice();
    const outgoing: Map<number, number> = new Map();
    for (const [freedom, { coordinate, scale }] of joints.entries()) {
      if (freedoms[freedom]!.state === "stiff") continue;
      const rate: number = after.rates[freedom]! / scale;
      if (rate === pose.rates[coordinate]) continue;
      rates[coordinate] = rate;
      if (fixed) outgoing.set(coordinate, rate);
    }
    // A fixed root cannot take up the gain. Its moving joints do so directly.
    if (fixed) {
      if (outgoing.size === 0) return { success: true, value: null };
      changed.set(body, outgoing);
    }
    // The impact leaves the pose as it is, so one sweep serves the speeds on both of its sides.
    const swept: ReturnType<typeof sweepMasses> = sweepMasses(passes, staging, [
      pose,
    ]);
    if (!swept.success) return swept;
    const before: IMassState = joinMasses(swept.value, [pose]);
    const behind: IMassState = joinMasses(swept.value, [
      { velocity: { linear: after.linear, angular: after.angular }, rates },
    ]);
    const { mass, centre } = before;
    const impulse: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(behind.velocity, before.velocity),
      mass,
    );
    // The wish applies to the whole change of momentum, including reactions
    // at other contacts and holds. A single contact gives only its own share.
    const launch = launches.get(body);
    if (launch) {
      compare(launch, wanted.get(body)!, impulse, after.angular);
      if (departures.has(body)) return { success: true, value: null };
    }
    const moment: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      behind.turning,
      before.turning,
    );
    if (
      AutoMovieGeometryVector3.length(impulse) <= mass * Number.EPSILON &&
      AutoMovieGeometryVector3.length(moment) <= mass * Number.EPSILON
    )
      return { success: true, value: null };
    const { statement } = near.find(({ a, b }) => a.body === body || b.body === body) ??
      first;
    return {
      success: true,
      value: {
        statement,
        body,
        second,
        coordinates: new Int32Array(0),
        at: centre,
        impulse,
        moment,
      },
    };
  }
}

/** What one strike does. */
interface IMet {
  readonly strike: IStrike;

  /** Metres in the world. */
  readonly point: IAutoMovieVector3;

  /** Unit direction from the striking side to the struck one. */
  readonly normal: IAutoMovieVector3;

  /** Push on the struck side, newton seconds, or `null` when both sides go on as they were. */
  readonly impulse: IAutoMovieVector3 | null;

  /** Closing speed before along the normal, metres per second. */
  readonly speed: number;
}

/** What the impacts of one second do. */
interface IImpacts {
  /** The strikes whose two sides meet there. */
  readonly met: readonly IMet[];

  /** What each body gains, the push of what bears it included. */
  readonly gains: readonly IStop[];

  /** How each body turns afterwards whose turning is stated, degrees per second, by its number. */
  readonly turnings: ReadonlyMap<number, IAutoMovieVector3>;

  /** Outgoing joint rates on fixed roots, by body and coordinate, in the rig's units per second. */
  readonly changed: ReadonlyMap<number, ReadonlyMap<number, number>>;
}
