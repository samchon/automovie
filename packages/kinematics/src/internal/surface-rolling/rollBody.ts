import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { IPlaceState } from "../least-work/IPlaceState";
import { coordinateName } from "../least-work/coordinateName";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { foldMotion } from "../least-work/foldMotion";
import { movementIndex } from "../least-work/movementIndex";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { poseBody } from "../least-work/poseBody";
import { readCoordinate } from "../least-work/readCoordinate";
import { readKnot } from "../least-work/readKnot";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRollLook } from "./IRollLook";
import type { IRollSection } from "./IRollSection";
import type { IRollView } from "./IRollView";
import type { IRoller } from "./IRoller";
import type { IRollingLead } from "./IRollingLead";
import type { ISlipBound } from "./ISlipBound";
import type { IWalked } from "./IWalked";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { boundSlip } from "./boundSlip";
import { isLeftByLaw } from "./isLeftByLaw";
import { listRollSections } from "./listRollSections";
import { placeFixed } from "./placeFixed";
import { prepareRollSection } from "./prepareRollSection";
import { readRoller } from "./readRoller";
import { rollAxle } from "./rollAxle";
import { rollingCuts } from "./rollingCuts";
import { slopeRows } from "./slopeRows";
import { walkRolling } from "./walkRolling";
import { writeRolled } from "./writeRolled";

/**
 * Lay what rolling adds to one body from its first touch to the end of the movement.
 *
 * The steps of the walk read the movement at single seconds, so the movement that comes out of them
 * is checked after folding. Where {@link boundSlip} exceeds a relation's limit, try a finer walk
 * while it more than halves the worst ratio to a limit. Retain the previous correction if the
 * finer walk loses a bound. Report both unresolved slip and contacts without a bound.
 */
export function rollBody(
  props: AutoMovieKinematicsSurfaceRolling.ILed,
): IAutoMovieStagingResult<Answer, Answer> {
  const { staging, pieces, body } = props;
  if (props.leads.length === 0) return NOTHING.answer;
  let made: IMade = walkBody(props, 1);
  if (made.touches.length === 0) return made.answer;
  let checked: ICheck = check(made);
  for (let share: number = 1 / 4; checked.finer; share /= 4) {
    const next: IMade = walkBody(props, share);
    if (next.touches.length === 0) break;
    const again: ICheck = check(next);
    if (again.most >= checked.most / 2 && again.most > 0) break;
    if (again.slips.some(({ bound }, i) => bound === null && checked.slips[i]!.bound !== null))
      break;
    made = next;
    checked = again;
  }

  const { answer } = made;
  return answerWith(answer.value, [
    ...(answer.success ? [] : answer.errors),
    ...(answer.warnings ?? []),
    ...checked.slips.flatMap(({ roller, bound }): readonly StagedFinding[] =>
      bound !== null && bound.most <= roller.tolerance.distance ? [] : [tellSlip(roller.statement, bound)]),
  ]);

  /** Bound the slip of each touch in the movement that was made. */
  function check({ answer: { value: { corrections } }, touches, worked }: IMade): ICheck {
    const folded = foldMotion({
      pieces: pieces.filter((one) => one.body === body),
      corrections,
      demand: null,
      tolerance: staging.staging.tolerance,
    });
    if (!folded.success)
      return {
        most: Infinity,
        finer: false,
        slips: touches.map(({ roller }) => ({ roller, bound: null })),
      };
    let next: number = 0;
    const rolled: readonly IAutoMovieResolvedPieces[] = pieces.map((one) =>
      (one.body === body ? folded.value[next++]! : one));
    const pieceIndex = movementIndex({ pieces: rolled });
    let most: number = 0;
    let finer: boolean = false;
    const slips = touches.map(({ roller, interval }): ISlip => {
      const { distance } = roller.tolerance;
      const bound: ISlipBound | null = boundSlip({
        staging,
        pieces: rolled,
        pieceIndex,
        roller,
        interval,
        allowed: distance,
      });
      if (bound !== null && bound.most > distance) {
        most = Math.max(most, bound.most / distance);
        const own: IWorked | undefined = worked.find(({ interval: { start, end } }) =>
          start <= bound.fastest && bound.fastest < end);
        finer ||= own !== undefined &&
          !isLeftByLaw(staging, rolled, own.section, roller.pair, bound.fastest);
      }
      return { roller, bound };
    });
    return { most, finer, slips };
  }
}

/** Tell that the slip of a touch is more than the tolerance or has no bound. */
function tellSlip(statement: number, bound: ISlipBound | null): StagedFinding {
  return {
    ...refuseWay(
      "AutoMovieKinematicsSurfaceRolling.roll",
      {
        kind: "undecided",
        value: bound && bound.most,
        expected: "A slip that is bounded within the tolerance at every second",
        reason: bound === null
          ? "The slip was laid from readings at single seconds. No bound of it is known between them, because the lower surface is curved, a frame has no known rates, only one direction is held along a turning axis, or the touch jumps too often."
          : `The sides may slip by up to ${bound.most} m on each other. Shorter steps did not take this away, as where several round sides exclude each other's way.`,
        fix: bound === null
          ? "Check this touch in the finished movement, or let a round side touch a plane or a ball touch a ball."
          : "Let the round sides turn or steer so that all of them can roll, or allow the slip in the relation.",
      },
      ["statements", statement],
    ).errors[0]!,
    severity: "warning",
  };
}

/**
 * Walk one body from its first touch to the end of the movement.
 *
 * Each stretch goes on from where the one before it ends, so a wheel keeps its turns from one
 * touch to the next. What nothing leads any more runs on with the rate that it had. Where a
 * statement takes a coordinate over, only the whole turns stay by which it is ahead of it, or
 * all that rolling has brought when the statement goes on from there.
 *
 * @param share Share of the tolerance that the steps may spend. A quarter halves them.
 */
function walkBody(
  {
    staging,
    pieces,
    body,
    leads: asked,
    taken,
  }: AutoMovieKinematicsSurfaceRolling.ILed,
  share: number,
): IMade {
  const { rig } = staging.bodies[body]!;
  let { distance, angle, time } = staging.staging.tolerance;
  const findings: StagedFinding[] = [];
  const tell = (
    kind: "conflict" | "missing" | "undecided",
    value: number | null,
    expected: string,
    reason: string,
    fix: string,
  ): void => {
    findings.push(
      ...refuseWay(
        "AutoMovieKinematicsSurfaceRolling.roll",
        { kind, value, expected, reason, fix },
        ["statements", asked[0]!.statement],
      ).errors,
    );
  };
  const entries: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one): boolean => one.body === body,
  );
  if (entries.length === 0) return NOTHING;
  let begin = Infinity;
  let end = -Infinity;
  const edges = new Set<number>();
  for (const { interval } of entries) {
    begin = Math.min(begin, interval.start);
    end = Math.max(end, interval.end);
    edges.add(interval.start);
    edges.add(interval.end);
  }
  // A cut changes the interval of a lead, but keeps its surfaces and carrier.
  const rollers = asked.length > 1 ? new Map<number, ReturnType<typeof readRoller>>() : null;
  const leads = asked.flatMap(
    ({ statement, interval: own, coordinates, shifts, turns, pivot }) => {
      let roller: IRoller | string | null | undefined = rollers?.get(statement);
      if (roller === undefined) {
        roller = readRoller(staging, statement);
        rollers?.set(statement, roller);
      }
      if (roller === null || typeof roller === "string") return [];
      const interval: IAutoMovieMotionInterval = {
        start: own.start,
        end: Math.min(own.end, end),
      };
      if (interval.start >= interval.end) return [];
      // One set of correction curves serves all the contacts on the body.
      distance = Math.min(distance, roller.tolerance.distance);
      angle = Math.min(angle, roller.tolerance.angle);
      time = Math.min(time, roller.tolerance.time);
      const lead: IRollingLead = {
        roller,
        round: roller.pair.round.body === body,
        coordinates: Array.from(coordinates),
        shifts,
        turns,
        pivot: pivot ?? { x: 0, y: 0, z: 0 },
      };
      return [{ lead, interval }];
    },
  );
  if (leads.length === 0) return NOTHING;

  if (
    entries.length === 1 && leads.length === 1 && taken.length === 0 &&
    leads[0]!.interval.start === begin && leads[0]!.interval.end === end
  ) {
    const corrections = rollAxle(staging, pieces, entries[0]!, leads[0]!.lead);
    // Its cubics follow the way of the axle exactly, so nothing is left to check.
    if (corrections !== null)
      return { ...NOTHING, answer: { success: true, value: { corrections } } };
  }

  const movesRoot: boolean = leads.some(
    ({ lead }): boolean => lead.shifts || lead.turns,
  );
  const lastTouch = leads.reduce((last, { interval }) => Math.max(last, interval.end), begin);

  const worked: IWorked[] = [];
  const pieceIndex = movementIndex({ pieces });
  const cutsByRoller = new Map<IRoller, ReturnType<typeof rollingCuts.prepare>>();
  let state: Float64Array = new Float64Array(
    ROLL_COORDINATES + rig.coordinates.length,
  );
  state[6] = 1;
  const changes = new Map<number, Map<number, boolean>>();
  for (const { coordinate, second, goesOn } of taken) {
    let at = changes.get(second);
    if (at === undefined) {
      at = new Map();
      changes.set(second, at);
    }
    // All statements taking over the same axis must continue it.
    at.set(coordinate, goesOn === true && at.get(coordinate) !== false);
  }
  /** Every coordinate that rolling moves. */
  const led: Set<number> = new Set();
  /** Those of them that no statement has taken over since. */
  const running: Set<number> = new Set();
  /** Those that a statement moves on from where the rolling has led them. */
  const carried: Set<number> = new Set();
  /** Seconds at which the body jumps, so that its curves are written apart there. */
  const jumps: Set<number> = new Set();

  const sections = listRollSections(leads, end, [...changes.keys()]);
  const wholeDuration: number = sections.reduce(
    (sum: number, { interval }): number => sum + Math.max(0, interval.end - interval.start),
    0,
  );
  for (const { interval, leads: active } of sections) {
    const changed = changes.get(interval.start);
    const last: IWorked | undefined = worked.at(-1);
    const open: ReadonlySet<number> = new Set(
      active.flatMap(({ coordinates }): readonly number[] => coordinates),
    );
    const runs: Map<number, number> = new Map();
    for (const coordinate of [...running, ...carried]) {
      const { least, most } = rig.coordinates[coordinate]!;
      const goesOn = changed?.get(coordinate);
      if (goesOn !== undefined) {
        if (!goesOn) giveBack(coordinate, interval.start);
        running.delete(coordinate);
        if (goesOn) carried.add(coordinate);
        else carried.delete(coordinate);
      } else if (
        running.has(coordinate) &&
        !open.has(coordinate) &&
        least === -Infinity &&
        most === Infinity
      )
        runs.set(coordinate, playedRate(coordinate, interval.start));
    }
    for (const coordinate of open) {
      led.add(coordinate);
      running.add(coordinate);
      carried.delete(coordinate);
    }

    const takenRoot = movesRoot && last !== undefined && changed?.has(-1);
    if (takenRoot) {
      const fault = giveBackRoot(last, interval.start);
      if (fault !== null) return stop(fault);
      // After the final release there is no rolling correction left to fit.
      if (interval.start >= lastTouch && led.size === 0) break;
    }
    const cuts: Set<number> = new Set([interval.start, interval.end]);
    for (const { roller } of active) {
      let over = cutsByRoller.get(roller);
      if (!over) {
        over = rollingCuts.prepare(staging, pieces, roller.pair, pieceIndex.byBody);
        cutsByRoller.set(roller, over);
      }
      const own = over(interval);
      if (typeof own === "string") return stop(own);
      own.forEach((second: number): unknown => cuts.add(second));
    }
    const addCut = (second: number): void => {
      if (second > interval.start && second < interval.end) cuts.add(second);
    };
    edges.forEach(addCut);
    for (const entry of entries) {
      const curves = [entry.place, entry.attitude];
      for (const coordinate of led)
        curves.push(entry.coordinates[coordinate] ?? null);
      for (const curve of curves)
        if (curve !== null)
          listCurveKnots(curve, interval.start, interval.end, false).forEach(addCut);
    }

    const first: IRollingLead | undefined =
      active.find(({ shifts, turns }): boolean => shifts || turns) ??
      active[0];
    // Only a continuing root correction needs the former support. A coasting
    // joint or an incoming root can cross a gap after that support disappears.
    const previousAnchor = movesRoot && !takenRoot ? last?.section.anchor : null;
    const section: IRollSection = {
      body,
      leads: active,
      runs,
      pivot: first?.pivot ?? last!.section.pivot,
      anchor:
        first === undefined
          ? previousAnchor ?? null
          : first.round
            ? first.roller.pair.flat
            : null,
    };
    const look: Look = prepareRollSection(staging, pieces, section, pieceIndex);
    if (movesRoot && last !== undefined && !takenRoot) {
      const isOther: boolean =
        last.section.anchor !== section.anchor ||
        last.section.pivot !== section.pivot;
      if (isOther) {
        const fault = restate(last, section, look, interval.start);
        if (fault !== null) return stop(fault);
      }
    }
    // C1-continuity rounding guard across interior spline knots (not a visual tolerance:
    // merging stretches discards the right-hand sample and runs slopeRows across the seam,
    // so only floating-point Horner/transform rounding may merge while real jumps and corners split).
    const duration: number = Math.max(interval.end - interval.start, 1);
    const placeTol: number = Math.min(1e-9, distance * 1e-6);
    const angleRadTol: number = Math.min(
      1e-9,
      AutoMovieGeometryMath.radians(angle) * 1e-6,
    );
    const speedTol: number = Math.min(1e-9, (distance / duration) * 1e-6);
    const spinTol: number = Math.min(
      1e-9,
      (AutoMovieGeometryMath.radians(angle) / duration) * 1e-6,
    );
    const coordDegRateTol: number = Math.min(1e-9, (angle / duration) * 1e-6);
    const isEntrySmooth = (second: number): boolean => {
      const entry = entries.find(
        ({ interval: own }) => own.start < second && second < own.end,
      );
      if (entry === undefined) return false;
      const checkCurve = (
        curve: IAutoMovieResolvedPieces["place"],
        valueTol: number,
        rateTol: number,
      ): boolean => {
        if (curve === null) return true;
        const left = readKnot(curve, second, "left");
        const right = readKnot(curve, second, "right");
        for (let c: number = 0; c < left.value.length; ++c) {
          const lv: number = left.value[c]!;
          const rv: number = right.value[c]!;
          const lr: number = left.rate[c]!;
          const rr: number = right.rate[c]!;
          if (
            Math.abs(lv - rv) > valueTol + 1e-12 * Math.max(Math.abs(lv), Math.abs(rv)) ||
            Math.abs(lr - rr) > rateTol + 1e-11 * Math.max(Math.abs(lr), Math.abs(rr))
          )
            return false;
        }
        return true;
      };
      if (!checkCurve(entry.place, placeTol, speedTol)) return false;
      if (!checkCurve(entry.attitude, angleRadTol, spinTol)) return false;
      for (const coordinate of led) {
        const curve = entry.coordinates[coordinate] ?? null;
        if (curve === null) continue;
        const allowance: number = coordinateTolerance(
          rig,
          coordinate,
          { distance, angle, time },
        );
        if (
          !checkCurve(
            curve,
            Math.min(1e-9, allowance * 1e-6),
            Math.min(1e-9, (allowance / duration) * 1e-6),
          )
        )
          return false;
      }
      return true;
    };
    const sectionShare: number =
      wholeDuration > 0
        ? Math.max(1e-6, (interval.end - interval.start) / wholeDuration)
        : 1;
    const walked = walkRolling({
      rig,
      look,
      begin: state,
      cuts: [...cuts].sort((a: number, b: number): number => a - b),
      slow: distance / (interval.end - interval.start),
      ready: interval.start <= begin,
      mustSplit: edges,
      isEntrySmooth,
      turnBudget: {
        angle: AutoMovieGeometryMath.radians(angle) * sectionShare * share,
        distance: distance * sectionShare * share,
      },
      smooth: {
        distance: placeTol,
        angle: angleRadTol,
        speed: speedTol,
        spin: spinTol,
        coordinateDeg: coordDegRateTol,
      },
    });
    if (typeof walked === "string") return stop(walked);
    if ("undecided" in walked) {
      tell(
        "undecided",
        walked.residual,
        "A rolling step within the requested tolerance at binary64 clock precision",
        walked.undecided,
        "Increase the tolerance or slow the rolling motion across that interval.",
      );
      return { ...NOTHING, answer: answerWith({ corrections: [] }, findings) };
    }
    if (interval.start > begin)
      for (const [coordinate, lacks] of walked.set) {
        if (Math.abs(lacks) <= angle) continue;
        jumps.add(interval.start);
        tell(
          "conflict",
          lacks,
          "A round side that heads along its way when it begins to touch",
          `At ${interval.start} s "${coordinateName(rig, coordinate)}" has to turn by ${lacks} at once, so that the round side heads along its way.`,
          "State the coordinate before the touch, or let the way begin in the direction that is there.",
        );
      }
    worked.push({ interval, section, look, walked });
    state = walked.state;
  }
  if (worked.length === 0) return NOTHING;
  const corrections: readonly IAutoMovieResolvedPieces[] | string =
    writeRolled({
      staging,
      pieces,
      body,
      stretches: worked.flatMap(({ walked }) => walked.stretches),
      led,
      movesRoot,
      jumps,
      tolerance: { distance, angle, time },
      reach: worked.reduce(
        (far, { walked }) => Math.max(far, walked.reach),
        distance,
      ),
    });
  return typeof corrections === "string"
    ? stop(corrections)
    : { answer: answerWith({ corrections }, findings), worked, touches: listTouches(leads) };

  /** How fast a coordinate is played at the end of what was walked, in its own unit. */
  function playedRate(coordinate: number, second: number): number {
    const views: readonly IRollView[] = worked.at(-1)!.walked.stretches.at(-1)!;
    const near: readonly IRollView[] = views.slice(-3);
    const added: number = slopeRows(
      near.map((one): number => one.second),
      near.map(({ added: all }): readonly number[] => [all[coordinate]!]),
    ).at(-1)![0]!;
    return (
      added +
      readCoordinate(
        staging,
        pieces,
        { body, coordinates: Int32Array.of(coordinate) },
        second,
        "left",
      ).rate
    );
  }

  /** Write the root that is reached in the axes and about the pivot of the next stretch. */
  function restate(
    last: IWorked,
    { anchor, pivot }: IRollSection,
    look: Look,
    second: number,
  ): string | null {
    const reached: IRollLook | string = last.look(second, "right", state);
    if (typeof reached === "string") return reached;
    const fresh: IRollLook | string = look(second, "right", withoutRoot());
    if (typeof fresh === "string") return fresh;
    const around: IPlaceState | string | null =
      anchor === null
        ? null
        : placeFixed(staging, pieces, anchor, second, "right");
    if (typeof around === "string") return around;
    const there: IAutoMovieRigidTransform =
      around === null
        ? reached.root
        : placeSeenFrom(around, { at: reached.root, velocity: REST_VELOCITY })
            .at;
    const { add, subtract } = AutoMovieGeometryVector3;
    const { inverse, multiply, normalize, rotateVector } =
      AutoMovieGeometryQuaternion;
    const turned: IAutoMovieQuaternion = normalize(
      multiply(there.rotation, inverse(fresh.stated.rotation)),
    );
    const pivoted = ({
      position,
      rotation,
    }: IAutoMovieRigidTransform): IAutoMovieVector3 =>
      add(position, rotateVector(rotation, pivot));
    const moved: IAutoMovieVector3 = subtract(
      pivoted(there),
      pivoted(fresh.stated),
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
    const below = (side: AutoMovieCompilerSide): number =>
      readCoordinate(
        staging,
        pieces,
        { body, coordinates: Int32Array.of(coordinate) },
        second,
        side,
      ).value;
    // The statement may begin where the rolling has led, so what counts is the played value against its own.
    const ahead: number = below("left") + own - below("right");
    const { unit, least, most } = rig.coordinates[coordinate]!;
    const kept: number =
      unit === "deg" && least === -Infinity && most === Infinity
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
      tell(
        "conflict",
        ahead - kept,
        "A statement that begins where the rolling has led the coordinate",
        `At ${second} s "${coordinateName(rig, coordinate)}" stands ${ahead - kept} further than the statement that begins there asks. It jumps to the statement.`,
        "Let the statement begin at the value that is there, or let it state a change.",
      );
  }

  /** Leave the root to the statement that takes it over, and give what is missing. */
  function giveBackRoot(
    last: IWorked,
    second: number,
  ): string | null {
    const { length, subtract } = AutoMovieGeometryVector3;
    // The former support can disappear at release. Only the incoming owner
    // supplies the world pose on the right.
    const wanted = poseBody(staging, pieces, body, second, "right", new Map());
    if (typeof wanted === "string") return wanted;
    if (state.subarray(0, 6).some((one: number): boolean => one !== 0)) {
      state = withoutRoot();
      jumps.add(second);
    }
    const one: IAutoMovieRigidTransform = last.walked.stretches
      .at(-1)!
      .at(-1)!.root;
    const other: IAutoMovieRigidTransform = wanted.root;
    const moved: number = length(subtract(one.position, other.position));
    const { x, y, z } = AutoMovieGeometryQuaternion.multiply(
      one.rotation,
      AutoMovieGeometryQuaternion.inverse(other.rotation),
    );
    const turned: number = AutoMovieGeometryMath.degrees(
      2 * AutoMovieGeometryMath.asin(Math.min(1, length({ x, y, z }))),
    );
    if (moved > distance || turned > angle)
      tell(
        "conflict",
        moved > distance ? moved : turned,
        "A statement that begins where the rolling has led the body",
        `At ${second} s ${staging.bodies[body]!.id} stands ${moved} m and ${turned} degrees away from where the statement that begins there wants it. It jumps to the statement.`,
        "Let the statement begin at the place that is there.",
      );
    return null;
  }

  /** What was reached, with the root as its own movement has it. */
  function withoutRoot(): Float64Array {
    const plain: Float64Array = state.slice();
    plain.set([0, 0, 0, 0, 0, 0, 1]);
    return plain;
  }

  function stop(missing: string): IMade {
    tell(
      "missing",
      null,
      "A movement of both sides since they began to touch",
      missing,
      "Lay the movement of both sides first.",
    );
    return { ...NOTHING, answer: answerWith({ corrections: [] }, findings) };
  }
}

/** Join what leads one after another in one relation, since its slip adds up over the whole touch. */
function listTouches(
  leads: readonly { readonly lead: IRollingLead; readonly interval: IAutoMovieMotionInterval }[],
): readonly ITouch[] {
  const touches: ITouch[] = [];
  const last = new Map<number, number>();
  for (const { lead: { roller }, interval } of [...leads].sort((a, b) =>
    a.interval.start - b.interval.start)) {
    const { statement } = roller;
    const at: number | undefined = last.get(statement);
    if (at !== undefined && touches[at]!.interval.end >= interval.start) {
      const { start, end } = touches[at]!.interval;
      touches[at] = {
        roller,
        interval: { start, end: Math.max(end, interval.end) },
      };
      continue;
    }
    last.set(statement, touches.length);
    touches.push({ roller, interval });
  }
  return touches;
}

type Answer = AutoMovieKinematicsSurfaceRolling.IRolled;
type Look = ReturnType<typeof prepareRollSection>;

/** What a walk has made of a body. */
interface IMade {
  readonly answer: IAutoMovieStagingResult<Answer, Answer>;
  readonly worked: readonly IWorked[];

  /** The touches whose slip is to be checked, none where the answer is exact or empty. */
  readonly touches: readonly ITouch[];
}

/** A body to which rolling adds nothing. */
const NOTHING: IMade = {
  answer: { success: true, value: { corrections: [] } },
  worked: [],
  touches: [],
};

/** A relation for as long as both sides touch without a break. */
interface ITouch {
  readonly roller: IRoller;
  readonly interval: IAutoMovieMotionInterval;
}

/** The slip of a touch, with no bound where none is known. */
interface ISlip {
  readonly roller: IRoller;
  readonly bound: ISlipBound | null;
}

/** The slips of all touches of a body. */
interface ICheck {
  /** Greatest ratio of slip to its limit among exceeded limits, or zero. */
  readonly most: number;

  /** Whether shorter steps can take some of it away. */
  readonly finer: boolean;
  readonly slips: readonly ISlip[];
}

/** A stretch that is worked out. */
interface IWorked {
  readonly interval: IAutoMovieMotionInterval;
  readonly section: IRollSection;
  readonly look: Look;
  readonly walked: IWalked;
}
