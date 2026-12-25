import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import type { IStop } from "../joint-keeping/IStop";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "../mass-leading/IMassState";
import { massAt } from "../mass-leading/massAt";
import { arrivesAt } from "../target-solving/arrivesAt";
import type { IImpactBody } from "./IImpactBody";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import { pushOfStrike } from "./pushOfStrike";
import { writeImpact } from "./writeImpact";

/**
 * Resolve the impacts of one second with the speeds that the bodies have in a movement.
 *
 * A strike whose end does not get to its target meets nothing. How far it misses is told where its
 * pose is judged. A struck body whose departure is stated gains what it needs for that, whatever the
 * strike gives. The difference is told as a warning, because nothing stated is missed.
 *
 * @param pieces The movement. What comes before the second counts.
 * @param strikes All that is declared for that second, at least one.
 */
export function impactsAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  strikes: readonly IStrike[],
): IAutoMovieStagingResult<IImpacts, IImpacts> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const { second } = strikes[0]!;
  const findings: IPasses.IFinding[] = [];
  const wanted: Map<IStrike, IPushed> = new Map();
  for (const strike of strikes) {
    const pushed: ReturnType<typeof pushOfStrike> = pushOfStrike(
      timed,
      { pieces },
      strike.statement,
    );
    findings.push(...findingsOf(pushed));
    if (strike.kind !== "end" && pushed.value) wanted.set(strike, pushed.value);
  }
  const met: IMet[] = [];
  const gains: IStop[] = [];
  const turnings: ReadonlyMap<number, IAutoMovieVector3> = new Map(
    [...wanted].flatMap(([{ b: { body } }, { angular }]) => (angular === null
      ? []
      : [[body, angular] as const])),
  );
  const near: readonly IStrike[] = strikes.filter((strike) =>
    arrivesAt(timed, pieces, strike),
  );
  // Where no strike gets to its target nothing is pushed.
  const [first] = near;
  if (first !== undefined) {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readBefore();
    if (!pose.success) return { ...pose, value: { met, gains, turnings } };
    const written: ReturnType<typeof writeImpact> = writeImpact(
      timed,
      pieces,
      pose.value,
      near,
      near.map((strike) => wanted.get(strike)?.normal ?? null),
    );
    if (!written.success)
      return { ...written, value: { met, gains, turnings } };
    const { request, bodies, touches, parts } = written.value;
    const impact = AutoMoviePhysicsImpact.resolve(request);
    const { statement } = first;
    findings.push(
      ...near.flatMap((strike) => strike.findings.map((finding) => placeFinding(staging, strike.statement, finding))),
    );
    findings.push(
      ...findingsOf(impact).map((finding) => placeFinding(staging, statement, { ...finding, segments: [] })),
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
        if (one !== null) met.push(one);
        const asked: IPushed | undefined = wanted.get(strike);
        if (asked !== undefined) compare(strike, asked, one?.impulse ?? null);
      }
      for (const [index, one] of bodies.entries()) {
        const gain: IAutoMovieStagingResult<IStop | null> = gainOf(
          one,
          impact.value.bodies[index]!,
          first,
        );
        if (!gain.success) return { ...gain, value: { met, gains, turnings } };
        if (gain.value !== null) gains.push(gain.value);
      }
    }
  }
  for (const [{ statement, b: { body } }, { push, at }] of wanted)
    gains.push({ statement, body, second, coordinates: new Int32Array(0), at, impulse: push, moment: { x: 0, y: 0, z: 0 } });
  return answerWith({ met, gains, turnings }, findings);

  /** The state just before. A body that begins there has only that behind it. */
  function readBefore(): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
    const left: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side: "left",
    });
    if (!left.success) return left;
    const others: readonly number[] = [...staging.bodies.keys()].filter(
      (body) => !left.value.bodies.some((one) => one.body === body),
    );
    const right: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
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
    if (speed <= tolerance.distance) return null;
    return {
      strike,
      point,
      normal,
      impulse: strike.answers.includes(true) ? impulse : null,
      speed,
    };
  }

  function compare(
    { statement, b }: IStrike,
    { push, mass, tolerance: most }: IPushed,
    impulse: IAutoMovieVector3 | null,
  ): void {
    const missed: number = AutoMovieGeometryVector3.distance(push, impulse ?? { x: 0, y: 0, z: 0 }) /
      mass;
    if (missed <= most) return;
    const { id } = staging.bodies[b.body]!;
    findings.push(placeFinding(staging, statement, stagingFinding({
      kind: "missed",
      severity: "warning",
      segments: [],
      value: missed,
      expected: `A push that lets ${id} leave as it is stated, within ${most} m/s`,
      reason: `The strike at ${second} s would let ${id} leave with a speed that is ${missed.toPrecision(3)} m/s away from the stated one. It leaves as stated.`,
      fix: "Let the strike arrive with another speed, or state another departure.",
    })));
  }

  /** What a body gains, or `null` for one that nothing changes. One that no strike names gets its gain from the first. */
  function gainOf(
    { pose, joints }: IImpactBody,
    after: AutoMoviePhysicsImpact.IAfter,
    first: IStrike,
  ): IAutoMovieStagingResult<IStop | null> {
    const { body } = pose;
    if (
      staging.bodies[body]!.fixed ||
      [...wanted.keys()].some(({ b }) => b.body === body)
    )
      return { success: true, value: null };
    const rates: Float64Array = pose.rates.slice();
    for (const [freedom, { coordinate, scale }] of joints.entries())
      rates[coordinate] =
      after.rates[freedom]! / scale;
    const before: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      { bodies: [pose] },
      [body],
    );
    if (!before.success) return before;
    const behind: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      {
        bodies: [
          {
            ...pose,
            velocity: { linear: after.linear, angular: after.angular },
            rates,
          },
        ],
      },
      [body],
    );
    if (!behind.success) return behind;
    const { mass, centre } = before.value;
    const impulse: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(
        behind.value.velocity,
        before.value.velocity,
      ),
      mass,
    );
    const moment: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      behind.value.turning,
      before.value.turning,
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
}
