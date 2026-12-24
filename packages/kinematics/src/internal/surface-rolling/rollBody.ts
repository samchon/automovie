import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { ICurveKnot } from "../least-work/ICurveKnot";
import type { IPlaceState } from "../least-work/IPlaceState";
import { carryingFrame } from "../least-work/carryingFrame";
import { coordinateName } from "../least-work/coordinateName";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { curveKnots } from "../least-work/curveKnots";
import { cutSeconds } from "../least-work/cutSeconds";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { readCoordinate } from "../least-work/readCoordinate";
import { readKnot } from "../least-work/readKnot";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRollSection } from "./IRollSection";
import type { IRolledBody } from "./IRolledBody";
import type { IRoller } from "./IRoller";
import type { IRollingLead } from "./IRollingLead";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { fitClosest } from "./fitClosest";
import { listRollSections } from "./listRollSections";
import { placeFixed } from "./placeFixed";
import { prepareFlow } from "./prepareFlow";
import { prepareRollSection } from "./prepareRollSection";
import { readRoller } from "./readRoller";
import { rollingCuts } from "./rollingCuts";
import { steerRoller } from "./steerRoller";

/**
 * Lay what rolling adds to one body from its first touch to the end of the movement.
 *
 * Each stretch goes on from where the one before it ends, so a wheel keeps its turns from one
 * touch to the next. What nothing leads any more runs on with the rate that it had. Where a
 * statement takes a coordinate over, only the whole turns stay by which it is ahead of it, or
 * all that rolling has brought when the statement goes on from there.
 */
export function rollBody(
  { staging, pieces, body, leads: asked, taken }: AutoMovieKinematicsSurfaceRolling.ILed,
): IAutoMovieStagingResult<Answer, Answer> {
  const { rig } = staging.bodies[body]!;
  const { distance, angle, time } = staging.staging.tolerance;
  const findings: StagedFinding[] = [];
  const tell = (
    kind: "conflict" | "missing" | "undecided",
    value: number | null,
    expected: string,
    reason: string,
    fix: string,
  ): void => {
    findings.push(
      ...refuseWay("AutoMovieKinematicsSurfaceRolling.roll", { kind, value, expected, reason, fix }, ["statements", asked[0]!.statement]).errors,
    );
  };
  const entries: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one): boolean => one.body === body,
  );
  const end: number = Math.max(
    ...entries.map(({ interval }): number => interval.end),
  );
  const leads = asked.flatMap(
    ({ statement, interval: own, coordinates, shifts, turns, pivot }) => {
      const roller: IRoller | string | null = readRoller(staging, statement);
      if (roller === null || typeof roller === "string") return [];
      const interval: IAutoMovieMotionInterval = {
        start: own.start,
        end: Math.min(own.end, end),
      };
      const lead: IRollingLead = {
        roller,
        round: roller.pair.round.body === body,
        coordinates: Array.from(coordinates),
        shifts,
        turns,
        pivot: pivot ?? { x: 0, y: 0, z: 0 },
      };
      return interval.start < interval.end ? [{ lead, interval }] : [];
    },
  );
  if (entries.length === 0 || leads.length === 0)
    return { success: true, value: { corrections: [] } };

  const whole: number = end -
    Math.min(...leads.map(({ interval }): number => interval.start));
  const movesRoot: boolean = leads.some(
    ({ lead }): boolean => lead.shifts || lead.turns,
  );
  const worked: IWorked[] = [];
  let state: Float64Array = new Float64Array(
    ROLL_COORDINATES + rig.coordinates.length,
  );
  state[6] = 1;
  const isTaken = (coordinate: number, second: number): boolean => taken.some(
    (one): boolean => one.coordinate === coordinate && one.second === second,
  );
  /** Every coordinate that rolling moves. */
  const led: Set<number> = new Set();
  /** Those of them that no statement has taken over since. */
  const running: Set<number> = new Set();
  /** Those that a statement moves on from where the rolling has led them. */
  const carried: Set<number> = new Set();
  /** Seconds at which the body jumps, so that its curves are written apart there. */
  const jumps: Set<number> = new Set();

  for (
    const { interval, leads: active } of
    listRollSections(
      leads,
      end,
      taken.map(({ second }): number => second),
    )
  ) {
    const last: IWorked | undefined = worked.at(-1);
    const open: ReadonlySet<number> = new Set(
      active.flatMap(({ coordinates }): readonly number[] => coordinates),
    );
    const runs: Map<number, number> = new Map();
    for (const coordinate of [...running, ...carried]) {
      if (isTaken(coordinate, interval.start)) {
        const goesOn: boolean = taken.every(
          (one): boolean => one.coordinate !== coordinate || one.second !== interval.start || one.goesOn === true,
        );
        if (!goesOn) giveBack(coordinate, interval.start);
        running.delete(coordinate);
        if (goesOn) carried.add(coordinate);
        else carried.delete(coordinate);
      } else if (
        running.has(coordinate) &&
        !open.has(coordinate) &&
        rig.coordinates[coordinate]!.least === -Infinity &&
        rig.coordinates[coordinate]!.most === Infinity
      ) {
        const before: IRolledBody | string = last!.read(interval.start, "left");
        if (typeof before === "string") return stop(before);
        runs.set(coordinate, before.played[coordinate]!);
      }
    }
    for (const coordinate of open) {
      led.add(coordinate);
      running.add(coordinate);
      carried.delete(coordinate);
    }

    const steers: Map<number, IAutoMovieStagedCurve> = new Map();
    const first: IRollingLead | undefined = active.find((
      { shifts, turns },
    ): boolean => shifts || turns) ??
      active[0];
    const cuts: Set<number> = new Set([interval.start, interval.end]);
    for (const { roller } of active) {
      const own: readonly number[] | string = rollingCuts(
        staging,
        pieces,
        roller.pair,
        interval,
      );
      if (typeof own === "string") return stop(own);
      own.forEach((second: number): unknown => cuts.add(second));
    }
    for (const entry of entries)
      for (const second of [
        entry.interval.start, entry.interval.end,
        ...[entry.place, entry.attitude, ...entry.coordinates.filter((
          _,
          coordinate: number,
        ): boolean => led.has(coordinate))]
          .flatMap((curve): number[] => (curve === null ? [] : curveKnots(curve))),
      ]) if (second > interval.start && second < interval.end) cuts.add(second);
    const rising = (): readonly number[] => [...cuts].sort(
      (a: number, b: number): number => a - b,
    );
    // A root that follows its wheels cannot tell them their direction as well.
    if (!active.some(({ shifts, turns }): boolean => shifts || turns))
      for (const { roller, coordinates, round } of active) {
        if (
          !round ||
          roller.steer < 0 ||
          !coordinates.includes(roller.steer) ||
          steers.has(roller.steer)
        )
          continue;
        const curve: IAutoMovieStagedCurve | string | null = steerRoller(
          staging,
          pieces,
          roller,
          rising(),
        );
        if (typeof curve === "string") return stop(curve);
        if (curve === null) continue;
        steers.set(roller.steer, curve);
        curveKnots(curve).forEach(
          (second: number): unknown => second > interval.start && second < interval.end && cuts.add(second),
        );
      }

    const section: IRollSection = {
      body,
      leads: active,
      steers,
      runs,
      pivot: first?.pivot ?? last!.section.pivot,
      anchor: first === undefined
        ? last!.section.anchor
        : first.round
          ? first.roller.pair.flat
          : null,
    };
    const roll: ReturnType<typeof prepareRollSection> = prepareRollSection(
      staging,
      pieces,
      section,
    );
    if (movesRoot && last !== undefined) {
      const isOther: boolean = last.section.anchor !== section.anchor ||
        last.section.pivot !== section.pivot;
      const fault: string | null = isTaken(-1, interval.start)
        ? giveBackRoot(last, roll, interval.start)
        : isOther
          ? restate(last, section, roll, interval.start)
          : null;
      if (fault !== null) return stop(fault);
    }
    for (const [coordinate, curve] of steers) {
      const own: number = state[ROLL_COORDINATES + coordinate]!;
      const first: number = readKnot(curve, interval.start, "right").value[0]!;
      const { least, most } = rig.coordinates[coordinate]!;
      // The axis may have turned by half turns more than the direction asks, and goes on so.
      const more: number = least === -Infinity && most === Infinity
        ? 180 * Math.round((own - first) / 180)
        : 0;
      state = state.slice();
      state[ROLL_COORDINATES + coordinate] = more;
      const lacks: number = first + more - own;
      if (
        interval.start > Math.min(...entries.map((one): number => one.interval.start)) &&
        Math.abs(lacks) > angle
      ) {
        jumps.add(interval.start);
        tell(
          "conflict",
          lacks,
          "A round side that heads along its way when it begins to touch",
          `At ${interval.start} s "${coordinateName(rig, coordinate)}" has to turn by ${lacks} at once, so that the round side heads along its way.`,
          "State the coordinate before the touch, or let the way begin in the direction that is there.",
        );
      }
    }

    const start: IRolledBody | string = roll(interval.start, "right", state);
    if (typeof start === "string") return stop(start);
    const reach: number = Math.max(start.reach, distance);
    const flow = prepareFlow({
      rates: (second, side, there) => {
        const found: IRolledBody | string = roll(second, side, there);
        return typeof found === "string" ? found : found.rates;
      },
      begin: state,
      cuts: rising(),
      away: (one, other) => {
        const apart = (from: number, to: number): number =>
          Math.sqrt(
            one.slice(from, to).reduce(
              (sum: number, value: number, index: number): number => sum + (value - other[from + index]!) ** 2,
              0,
            ),
          );
        let greatest: number = Math.max(apart(0, 3), 2 * reach * apart(3, 7));
        for (
          let coordinate: number = 0;
          coordinate < rig.coordinates.length;
          ++coordinate
        ) {
          const away: number = Math.abs(
            one[ROLL_COORDINATES + coordinate]! - other[ROLL_COORDINATES + coordinate]!,
          );
          greatest = Math.max(greatest, rig.coordinates[coordinate]!.unit === "deg" ? AutoMovieGeometryMath.radians(away) * reach : away);
        }
        return greatest;
      },
      allowed: distance / 4,
      whole,
      shortest: time,
    });
    const known: Map<string, IRolledBody | string> = new Map();
    const read = (
      second: number,
      side: AutoMovieCompilerSide,
    ): IRolledBody | string => {
      const name: string = `${second}${side}`;
      const old: IRolledBody | string | undefined = known.get(name);
      if (old !== undefined) return old;
      const reached: Float64Array | string = flow(second);
      const found: IRolledBody | string = typeof reached === "string"
        ? reached
        : roll(second, side, reached);
      known.set(name, found);
      return found;
    };
    worked.push({ interval, section, cuts: rising(), read, body: roll });
    const reached: Float64Array | string = flow(interval.end);
    if (typeof reached === "string") return stop(reached);
    state = reached.slice();
    // A steered coordinate has its turn beside the state, and hands it over where that ends.
    for (const [coordinate, curve] of steers)
      state[ROLL_COORDINATES +
      coordinate]! +=
      readKnot(curve, interval.end, "left").value[0]!;
  }
  if (worked.length === 0) return { success: true, value: { corrections: [] } };
  return write();

  /** The body at a second, by the stretch that lies on the asked side of it. */
  function at(
    second: number,
    side: AutoMovieCompilerSide,
  ): IRolledBody | string {
    const found: number = worked.findIndex(
      ({ interval: one }): boolean => (side === "left"
        ? second <= one.end
        : second < one.end),
    );
    // Without one, -1 reads the last.
    return worked.at(found)!.read(second, side);
  }

  function write(): IAutoMovieStagingResult<Answer, Answer> {
    const reach: number = Math.max(distance, ...worked.map((
      { read, interval },
    ): number => {
      const start: IRolledBody | string = read(interval.start, "right");
      return typeof start === "string" ? 0 : start.reach;
    }));
    const cuts: readonly number[] = worked.flatMap((one) => one.cuts);
    const span: IAutoMovieMotionInterval = {
      start: worked[0]!.interval.start,
      end: worked.at(-1)!.interval.end,
    };
    const corrections: IAutoMovieResolvedPieces[] = [];
    const parts = entries.flatMap((entry) => {
      const [start, end]: readonly [number, number] = [
        Math.max(span.start, entry.interval.start),
        Math.min(span.end, entry.interval.end),
      ];
      const borders: readonly number[] = [
        start,
        ...[...jumps].filter((one: number): boolean => one > start && one < end).sort((
          a: number,
          b: number,
        ): number => a - b),
        end,
      ];
      return start < end
        ? borders.slice(1).map((to: number, index: number) => ({
            entry,
            interval: { start: borders[index]!, end: to },
          }))
        : [];
    });
    for (const { entry, interval } of parts) {
      const times: readonly number[] = cutSeconds([], interval, cuts);
      const fit = (
        kind: IAutoMovieStagedCurve["kind"],
        read: (
          found: IRolledBody,
          second: number,
          side: AutoMovieCompilerSide,
        ) => Omit<ICurveKnot, "second"> | string,
        tolerance: number,
      ): IAutoMovieStagedCurve | string => {
        const laid = fitClosest(
          kind,
          (second, side): ICurveKnot | string => {
            const found: IRolledBody | string = at(second, side);
            const knot = typeof found === "string"
              ? found
              : read(found, second, side);
            return typeof knot === "string" ? knot : { second, ...knot };
          },
          times,
          tolerance,
          time,
        );
        if (typeof laid === "string") return laid;
        if (laid.tolerance > tolerance)
          tell("undecided", laid.tolerance, "A movement without a jump", `What rolling adds to ${staging.bodies[body]!.id} jumps, so its curve follows it within ${laid.tolerance} and not within ${tolerance}.`, "Begin or end a statement at the second at which the movement changes its course.");
        return laid.curve;
      };

      const coordinates: (IAutoMovieStagedCurve | null)[] = [];
      for (
        let coordinate: number = 0;
        coordinate < rig.coordinates.length;
        ++coordinate
      ) {
        if (!led.has(coordinate)) {
          coordinates.push(null);
          continue;
        }
        const near: number = coordinateTolerance(rig, coordinate, {
          distance,
          angle,
          time,
        });
        const turned: number = rig.coordinates[coordinate]!.unit === "deg"
          ? AutoMovieGeometryMath.degrees(distance / reach)
          : distance;
        const curve: IAutoMovieStagedCurve | string = fit(
          "scalar",
          ({ added }) => ({
            value: [added.values[coordinate]!],
            rate: [added.rates[coordinate]!],
          }),
          Math.min(near, turned) / 4,
        );
        if (typeof curve === "string") return stop(curve);
        coordinates.push(
          curve.coefficients.every((one: number): boolean => one === 0)
            ? null
            : curve,
        );
      }
      let [place, attitude]: [IAutoMovieStagedCurve | null, IAutoMovieStagedCurve | null] = [
        null,
        null,
      ];
      if (movesRoot && entry.place !== null && entry.attitude !== null) {
        const curves = [
          fit("place", (found, second, side) => rootOf(entry, found, second, side, "place"), distance / 4),
          // The four numbers of two attitudes are half of the angle between them apart.
          // They are a difference and no attitude, so none of them may change its sign.
          fit("scalar", (found, second, side) => rootOf(entry, found, second, side, "attitude"), Math.min(AutoMovieGeometryMath.radians(angle), distance / reach) / 8),
        ];
        const fault: IAutoMovieStagedCurve | string | undefined = curves.find(
          (one): boolean => typeof one === "string",
        );
        if (typeof fault === "string") return stop(fault);
        [place, attitude] = [curves[0] as IAutoMovieStagedCurve, { ...(curves[1] as IAutoMovieStagedCurve), kind: "attitude" }];
      }
      const still: Float64Array = new Float64Array(rig.coordinates.length);
      if (coordinates.some((one): boolean => one !== null))
        corrections.push({ body, interval, holder: entry.holder, place: null, attitude: null, coordinates, still });
      if (place !== null)
        corrections.push({ body, interval, holder: entry.holder, place, attitude, coordinates: coordinates.map((): null => null), still });
    }
    return answerWith({ corrections }, findings);
  }

  /** What the root has more than its curves, in the axes in which these are written. */
  function rootOf(
    entry: IAutoMovieResolvedPieces,
    { root }: IRolledBody,
    second: number,
    side: AutoMovieCompilerSide,
    name: "place" | "attitude",
  ): Omit<ICurveKnot, "second"> | string {
    const own: ICurveKnot = readKnot(entry[name]!, second, side);
    let there: IPlaceState = root;
    if (entry.holder >= 0) {
      const frame: IAutoMovieResolvedFrameFixed | null = carryingFrame(
        staging,
        entry.holder,
        body,
      );
      const holder: IPlaceState | string = frame === null
        ? `Relation ${entry.holder} names no link that carries it.`
        : placeFixed(
            staging,
            pieces,
            {
              ...frame,
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: AutoMovieGeometryQuaternion.identity(),
              },
            },
            second,
            side,
          );
      if (typeof holder === "string") return holder;
      there = placeSeenFrom(holder, root);
    }
    const { at: { position, rotation }, velocity: { linear, angular } } = there;
    const less = (
      value: readonly number[],
      rate: readonly number[],
    ): Omit<ICurveKnot, "second"> => ({
      value: value.map(
        (one: number, index: number): number => one - own.value[index]!,
      ),
      rate: rate.map(
        (one: number, index: number): number => one - own.rate[index]!,
      ),
    });
    if (name === "place")
      return less([position.x, position.y, position.z], [linear.x, linear.y, linear.z]);
    const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      {
        ...AutoMovieGeometryVector3.scale(angular, AutoMovieGeometryMath.radians(1) / 2),
        w: 0,
      },
      rotation,
    );
    const four = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [
      x,
      y,
      z,
      w,
    ];
    // It keeps the sign with which it left the curve, so a body that turns over and over has no jump.
    return less(four(rotation), four(change));
  }

  /** Write the root that is reached in the axes and about the pivot of the next stretch. */
  function restate(
    last: IWorked,
    section: IRollSection,
    roll: ReturnType<typeof prepareRollSection>,
    second: number,
  ): string | null {
    const reached: IRolledBody | string = last.body(second, "right", state);
    if (typeof reached === "string") return reached;
    const plain: Float64Array = state.slice();
    plain.set([0, 0, 0, 0, 0, 0, 1]);
    const fresh: IRolledBody | string = roll(second, "right", plain);
    if (typeof fresh === "string") return fresh;
    const { anchor, pivot } = section;
    const around: IPlaceState | string | null = anchor === null
      ? null
      : placeFixed(staging, pieces, anchor, second, "right");
    if (typeof around === "string") return around;
    const { at: there }: IPlaceState = around === null
      ? reached.root
      : placeSeenFrom(around, reached.root);
    const { add, subtract } = AutoMovieGeometryVector3;
    const { inverse, multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
    const { position, rotation } = fresh.stated.at;
    const turned: IAutoMovieQuaternion = normalize(
      multiply(there.rotation, inverse(rotation)),
    );
    const pivoted = (frame: IPlaceState["at"]): IAutoMovieVector3 => add(
      frame.position,
      rotateVector(frame.rotation, pivot),
    );
    const moved: IAutoMovieVector3 = subtract(
      pivoted(there),
      pivoted({ position, rotation }),
    );
    state = state.slice();
    state.set([
      moved.x,
      moved.y,
      moved.z,
      turned.x,
      turned.y,
      turned.z,
      turned.w,
    ]);
    return null;
  }

  /** Leave of a coordinate that a statement takes over the whole turns by which it is ahead of that statement. */
  function giveBack(coordinate: number, second: number): void {
    const own: number = state[ROLL_COORDINATES + coordinate]!;
    if (own === 0) return;
    const below = (side: AutoMovieCompilerSide): number => readCoordinate(
      staging,
      pieces,
      { body, coordinates: Int32Array.of(coordinate) },
      second,
      side,
    ).value;
    // The statement may begin where the rolling has led, so what counts is the played value against its own.
    const ahead: number = below("left") + own - below("right");
    const { unit, least, most } = rig.coordinates[coordinate]!;
    const kept: number = unit === "deg" && least === -Infinity && most === Infinity
      ? 360 * Math.round(ahead / 360)
      : 0;
    if (kept !== own) {
      state = state.slice();
      state[ROLL_COORDINATES + coordinate] = kept;
      jumps.add(second);
    }
    if (
      Math.abs(ahead - kept) >
      coordinateTolerance(rig, coordinate, { distance, angle, time })
    )
      tell("conflict", ahead - kept, "A statement that begins where the rolling has led the coordinate", `At ${second} s "${coordinateName(rig, coordinate)}" stands ${ahead - kept} further than the statement that begins there asks. It jumps to the statement.`, "Let the statement begin at the value that is there, or let it state a change.");
  }

  /** Leave the root to the statement that takes it over, and give what is missing. */
  function giveBackRoot(
    last: IWorked,
    roll: ReturnType<typeof prepareRollSection>,
    second: number,
  ): string | null {
    const { length, subtract } = AutoMovieGeometryVector3;
    const reached: IRolledBody | string = last.read(second, "left");
    if (typeof reached === "string") return reached;
    const plain: Float64Array = state.slice();
    plain.set([0, 0, 0, 0, 0, 0, 1]);
    const wanted: IRolledBody | string = roll(second, "right", plain);
    if (typeof wanted === "string") return wanted;
    if (state.subarray(0, 6).some((one: number): boolean => one !== 0)) {
      state = plain;
      jumps.add(second);
    }
    const [one, other] = [reached.root.at, wanted.root.at];
    const moved: number = length(subtract(one.position, other.position));
    const { x, y, z } = AutoMovieGeometryQuaternion.multiply(
      one.rotation,
      AutoMovieGeometryQuaternion.inverse(other.rotation),
    );
    const turned: number = AutoMovieGeometryMath.degrees(
      2 * AutoMovieGeometryMath.asin(Math.min(1, length({ x, y, z }))),
    );
    if (moved > distance || turned > angle)
      tell("conflict", moved > distance ? moved : turned, "A statement that begins where the rolling has led the body", `At ${second} s ${staging.bodies[body]!.id} stands ${moved} m and ${turned} degrees away from where the statement that begins there wants it. It jumps to the statement.`, "Let the statement begin at the place that is there.");
    return null;
  }

  function stop(missing: string): IAutoMovieStagingResult<Answer, Answer> {
    tell(
      "missing",
      null,
      "A movement of both sides since they began to touch",
      missing,
      "Lay the movement of both sides first.",
    );
    return answerWith({ corrections: [] }, findings);
  }
}

type Answer = AutoMovieKinematicsSurfaceRolling.IRolled;

/** A stretch that is worked out, with the body at each of its seconds. */
interface IWorked {
  readonly interval: IAutoMovieMotionInterval;
  readonly section: IRollSection;
  readonly cuts: readonly number[];
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IRolledBody | string;
  readonly body: ReturnType<typeof prepareRollSection>;
}
