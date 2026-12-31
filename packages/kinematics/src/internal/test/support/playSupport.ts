import type {
  AutoMovieCompilerSide,
  IAutoMovieFrameReference,
  IAutoMovieResolvedPose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBody,
  IAutoMovieStagingBodyStart,
  IAutoMovieStagingReport,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieKinematicsFramePlaying } from "../../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMovementWriting } from "../../../services/AutoMovieKinematicsMovementWriting";
import type { AutoMovieKinematicsPoseSolve } from "../../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReporting } from "../../../services/AutoMovieKinematicsStagingReporting";
import type { IPasses } from "../../leg-solving/IPasses";
import type { IPlayed } from "../../leg-solving/IPlayed";
import { playSteps } from "../../leg-solving/playSteps";
import { scoreMovement } from "../../leg-solving/scoreMovement";
import { bindOrder } from "../../solve-order/bindOrder";
import { isTooNear } from "../../span-correcting/isTooNear";
import { isUnborne } from "../../span-correcting/isUnborne";
import { nameSecond } from "../../staging-opening/nameSecond";
import { acceptStaged } from "../acceptStaged";
import { atMoment } from "../trial/atMoment";
import { momentAt } from "../trial/momentAt";
import { offsetFrom } from "../trial/offsetFrom";
import { onBody } from "../trial/onBody";
import { placeBody } from "../trial/placeBody";
import { spanOf } from "../trial/spanOf";
import { timeStaging } from "../trial/timeStaging";
import { TRIAL_ORIGIN } from "../trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../trial/TRIAL_SETTING";
import { supportRig } from "./supportRig";

/** Play the fixed seconds, keeping the movement to write shorter horizons without cancelling any statement. */
export function playSupport(
  props: playSupport.IProps,
  trace?: (
    kind: "check-in" | "check-out" | "solve-in" | "solve-out" |
      "solve-context" | "solved-context" | "rate-links" | "checked-context" | "rounds",
    value: unknown,
  ) => void,
  observe?: (...args: Parameters<IPasses["solvePose"]>) => void,
): playSupport.IResult {
  const { start = 2, end = 6, rig = {}, extra = [], statements, entry } = props;
  const times = new Set([start, end, ...props.times]);
  const body = placeBody("pair", supportRig(rig), {
    place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } },
    ...entry,
  });
  const tolerance = { ...TRIAL_SETTING.tolerance, distance: 0.001 };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "bear", tolerance, end: atMoment("end"),
    bodies: [{ ...body, exists: spanOf(atMoment("start")) }, ...extra, placeFloor()],
    statements: [
      momentAt("start", start), momentAt("end", end),
      ...Array.from(times, (time) => momentAt(stamp(time), time)),
      ...statements,
    ],
  });
  const findings: IPasses.IFinding[] = [];
  const solves: playSupport.ISolve[] = [];
  // Constant holds have only ordered seconds in the pose solve. The unit
  // still names the actual staging moment, even in a one-sided rate solve.
  const named = props.observeJoints
    ? new Map([...times].map((at) => [`${timed.staging.staging.id}/${nameSecond(timed, at)}/`, at] as const))
    : undefined;
  const joins: playSupport.IJoin[] = [];
  const failed: string[] = [];
  const attempts: playSupport.IAttempt[] = [];
  const calls = {
    checkBase: 0, sweepTree: 0, placeFrames: 0, readContacts: 0, joinPoses: 0,
    orderSolve: 0, layApproach: 0, moveMass: 0, layBase: 0, solvePose: 0,
  };
  const passes: IPasses = {
    ...timed.passes,
    tell: (finding) => { findings.push(finding); },
    solvePose: (unit, asked) => {
      observe?.(unit, asked);
      attempts.push({ unit, second: asked.second, side: asked.side });
      ++calls.solvePose;
      if (trace) {
        const { second, side, part, near, guess, rounds, rates, masses, reach, solids } = asked;
        const { former, kept, costs, habits } = asked;
        trace("solve-in", { unit, second, side, part, near, guess, former, kept, costs, habits, rounds, rates, masses, reach, solids });
        trace("solve-context", {
          unit,
          statements: Array.from(part.statements, (statement) => ({
            statement, address: asked.staging.statements[statement]!.address,
          })),
        });
      }
      const solved = timed.passes.solvePose(unit, asked);
      trace?.("solve-out", {
        unit, success: solved.success, errors: solved.success ? [] : solved.errors,
        rounds: solved.value?.rounds ?? null, answers: solved.value?.answers ?? null, pose: solved.value?.pose ?? null,
      });
      if (trace) {
        const { second, side } = asked;
        const { value } = solved;
        trace("solved-context", {
          unit, second, side, limits: value?.limits ?? null, stopped: value?.stopped ?? null,
          eased: value?.eased ?? null, yields: value?.yields ?? null,
        });
        trace("rate-links", {
          unit, second, side, freeRates: value?.freeRates ?? null, rateTies: value?.rateTies ?? null,
        });
      }
      if (solved.value !== null) solves.push({
        unit, solved: solved.value, second: asked.second, side: asked.side,
        ...(named && {
          near: asked.near,
          at: [...named].find(([prefix]) => unit.startsWith(prefix))?.[1] ?? null,
          active: Array.from(asked.part.statements, (i) => asked.staging.statements[i]!.address.path.join("/")),
        }),
      });
      if (!solved.success || solved.value === null) failed.push(unit);
      return solved;
    },
    checkBase: (unit, request) => {
      ++calls.checkBase;
      if (trace) {
        const { interval, pieces, masses, wanted } = request;
        trace("check-in", {
          unit, interval, pieces, masses, wanted, moves: calls.moveMass,
          roots: pieces.map(({ body, interval, place, attitude }) => ({ body, interval, place, attitude })),
        });
      }
      const result = timed.passes.checkBase(unit, request);
      if (trace) {
        const { value } = result;
        trace("check-out", {
          unit, success: result.success, errors: result.success ? [] : result.errors,
          violations: value?.violations ?? null, spans: value?.spans ?? null,
          checked: value,
          score: value && scoreMovement(request.staging, value),
          momentum: value && scoreMovement(request.staging, value, isUnborne),
          clearance: value && scoreMovement(request.staging, value, (miss) => isTooNear(request.staging, miss)),
        });
        trace("checked-context", {
          unit, untested: value?.untested ?? null, spans: value?.spans ?? null, violations: value?.violations ?? null,
        });
      }
      return result;
    },
    sweepTree: (...args) => { ++calls.sweepTree; return timed.passes.sweepTree(...args); },
    placeFrames: (...args) => { ++calls.placeFrames; return timed.passes.placeFrames(...args); },
    readContacts: (...args) => { ++calls.readContacts; return timed.passes.readContacts(...args); },
    joinPoses: (request) => {
      ++calls.joinPoses;
      if (props.observeJoints)
        for (const { body, coordinates } of request.unknowns)
          if (body === 0 && coordinates.length)
            joins.push({ coordinates, knots: request.knots });
      return timed.passes.joinPoses(request);
    },
    orderSolve: (...args) => { ++calls.orderSolve; return timed.passes.orderSolve(...args); },
    bindOrder: () => {
      const order = (timed.passes.bindOrder ?? bindOrder)();
      return (...args) => { ++calls.orderSolve; return order(...args); };
    },
    layApproach: (...args) => { ++calls.layApproach; return timed.passes.layApproach(...args); },
    moveMass: (...args) => {
      ++calls.moveMass;
      const result = timed.passes.moveMass(...args);
      props.observeMass?.(args[1], result.value);
      return result;
    },
    layBase: (...args) => { ++calls.layBase; return timed.passes.layBase(...args); },
  };
  const played = playSteps({ ...timed, passes }, {
    durations: [], limits: new Map(), wanted: [], counts: new Map(),
  }, null);
  assert.equal(played.type, "played");
  trace?.("rounds", { unit: timed.staging.staging.id, rounds: played.rounds });
  const read = (horizon: number): playSupport.IRead => {
    const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, { name: "bear", loose: [], end: horizon });
    if (!written.success) findings.push(...written.errors);
    const motion = written.value;
    assert.ok(motion, JSON.stringify(findings));
    const links = ["pelvis", "spine", "seat", "back",
      ...["left", "right"].flatMap((side) => ["Thigh", "Shank", "Foot", "Sole", "Heel", "Toe", "Ball"].map((name) => side + name)),
    ];
    const frames: IAutoMovieFrameReference[] = links.map((frame) => onBody("pair", frame));
    const extraFrames = [
      ["hipMass", "pelvis", 0, rig.hipAhead ?? rig.ahead ?? 0],
      ["topMass", "spine", 0.25, rig.ahead ?? 0],
    ] as const;
    for (const [name, frame, y, z] of extraFrames) {
      links.push(name);
      frames.push(offsetFrom(onBody("pair", frame), { x: 0, y, z }));
    }
    const reader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames, tolerance: tolerance.distance }));
    return {
      motion,
      at: (second, side = "right") => {
        const values = reader.read({ second, side });
        return (name) => {
          const frame = values[links.indexOf(name)];
          assert.ok(frame, `Missing ${name} at ${second} on the ${side}.`);
          return frame;
        };
      },
    };
  };
  const full = read(end);
  return {
    ...full, read, calls, work: () => calls.solvePose + calls.moveMass + calls.layBase, findings, solves, joins, failed, attempts,
    checked: played.checked, held: played.held,
    report: () => acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: played.timed.staging, schedule: played.timed.schedule, motion: full.motion,
      tracks: played.tracks, masses: played.movement.masses, laid: null,
      held: played.held, rounds: played.rounds, untested: played.checked.untested,
      violations: played.checked.violations, assumed: played.assumed, reads: played.timed.reads,
    })),
  };
}

/**
 * The floor `floor`, whose site `face` has the frame of the world. The world states no surface, so
 * a sole that meets it bears at one point, and one that meets this face bears on its whole patch.
 */
function placeFloor(): IAutoMovieStagingBody {
  const half: number = 20;
  return {
    ...placeBody("floor", {
      type: "rig", id: "floor", links: [{ id: "slab", mass: null, solids: [] }], joints: [],
      sites: [{
        id: "face", material: "rubber", on: { type: "link", id: "slab", frame: TRIAL_ORIGIN },
        surface: {
          type: "patch",
          outline: [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }],
        },
      }],
      materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    }, {}, true),
    exists: spanOf(atMoment("start")),
  };
}

/** A valid name shared by each occurrence of a time in a declaration. */
function stamp(time: number): string {
  return "at" + String(time).replace(".", "_");
}

export namespace playSupport {
  /** A body, its statements and their clock. */
  export interface IProps {
    readonly times: readonly number[];
    readonly statements: readonly IAutoMovieStagingStatement[];
    readonly start?: number;
    readonly end?: number;
    readonly rig?: supportRig.IProps;
    readonly entry?: Partial<IAutoMovieStagingBodyStart>;
    readonly extra?: readonly IAutoMovieStagingBody[];
    /** Retain the entering poses and the knots handed to joint interpolation. */
    readonly observeJoints?: boolean;
    /** Inspect the requested and achieved common centre before the pose fit. */
    readonly observeMass?: (
      request: Parameters<IPasses["moveMass"]>[1],
      result: ReturnType<IPasses["moveMass"]>["value"],
    ) => void;
  }

  /** Named frames of one sample. */
  export type ISample = (name: string) => AutoMovieKinematicsFramePlaying.IFrame;

  /** A written motion and its prepared reader. */
  export interface IRead {
    readonly motion: IAutoMovieStagedMotion;
    readonly at: (second: number, side?: AutoMovieCompilerSide) => ISample;
  }

  /** One solved pose with the name of its call. */
  export interface ISolve {
    readonly unit: string;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    readonly near?: IAutoMovieResolvedPose;
    readonly at?: number | null;
    readonly active?: readonly string[];
    readonly solved: AutoMovieKinematicsPoseSolve.ISolved;
  }

  /** The actual joint inputs after resolving the two sides of a contact. */
  export type IJoin = Pick<Parameters<IPasses["joinPoses"]>[0], "knots"> & {
    readonly coordinates: Int32Array;
  };

  /** Every request before dispatch, including ones with no returned pose. */
  export interface IAttempt {
    readonly unit: string;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
  }

  /** The full movement and the same movement written to an earlier end. */
  export interface IResult extends IRead, Pick<IPlayed, "checked" | "held"> {
    readonly read: (horizon: number) => IRead;
    /** Dispatches at each service boundary, including failures. */
    readonly calls: Readonly<Record<"checkBase" | "sweepTree" | "placeFrames" | "readContacts" | "joinPoses" |
      "orderSolve" | "layApproach" | "moveMass" | "layBase" | "solvePose", number>>;
    readonly work: () => number;
    readonly findings: readonly IPasses.IFinding[];
    /** Every pose that was solved, in the order of the calls. */
    readonly solves: readonly ISolve[];
    readonly joins: readonly IJoin[];
    /** Unsuccessful calls, including those that still returned a partial pose. */
    readonly failed: readonly string[];
    readonly attempts: readonly IAttempt[];
    /** The statement answers measured on the final motion. */
    readonly report: () => IAutoMovieStagingReport;
  }

  /** Name a moment on the clock. */
  export const when = (time: number) => atMoment(stamp(time));
}
