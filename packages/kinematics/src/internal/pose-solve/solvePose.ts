import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { sameValue } from "../motion-measuring/sameValue";
import { answerWith } from "../staged-answers/answerWith";
import { createGroundReuse } from "../statement-measuring/createGroundReuse";
import type { IGroundReuse } from "../statement-measuring/IGroundReuse";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { beginPose } from "./beginPose";
import { boundFlags } from "./boundFlags";
import { compareMisses } from "./compareMisses";
import { holdPose } from "./holdPose";
import { isWished } from "./isWished";
import { listLimits } from "./listLimits";
import { preparePoseRig } from "./preparePoseRig";
import { rateOfPose } from "./rateOfPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { turnNearer } from "./turnNearer";

/**
 * Solve one part at one moment: state it, search the pose, and read from the finished pose what
 * holds it, its rates and its answers. What was left out or assumed on the way is told beside
 * them.
 */
export function solvePose(
  props: AutoMovieKinematicsPoseSolve.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsPoseSolve.ISolved, AutoMovieKinematicsPoseSolve.ISolved> {
  return perform(props, work);
}

type Props = AutoMovieKinematicsPoseSolve.IProps;
interface IReading {
  readonly problem: IPoseProblem;
  readonly state: IPoseState;
}

export namespace solvePose {
  /** Share immutable rig layouts and the last reading only within this play. */
  export function prepare(): typeof AutoMovieKinematicsPoseSolve.solve {
    const reuse = createGroundReuse();
    const layouts = new Map<IAutoMovieResolvedRig, ReturnType<typeof preparePoseRig>>();
    const layout: typeof preparePoseRig = (rig) => {
      let plan = layouts.get(rig);
      if (plan === undefined) {
        plan = preparePoseRig(rig);
        layouts.set(rig, plan);
      }
      return plan;
    };
    let last: IReading | undefined;
    let busy = false;
    return (props, work) => {
      if (busy) return solvePose(props, work);
      const previous = last;
      busy = true;
      last = undefined;
      try {
        return perform(props, work, previous, (reading) => {
          last = reading;
        }, layout, reuse);
      } finally {
        busy = false;
      }
    };
  }
}

/** A change of side, carrier, costs, rates in the pose or any reading can
 * change the drift or the rows. Only bounds on the requested rates and
 * their passing flags may differ. Guesses must still give the same pose.
 */
function reuse(
  props: Props,
  { problem, state }: IReading,
): IPoseProblem | null {
  const before = problem.props;
  if (props.side !== before.side ||
      !Object.is(props.second, before.second) ||
      props.boundReach !== before.boundReach) return null;
  // A narrowed staging may wrap the same resolved statements again. Compare
  // every field, but never walk an unfamiliar rig to justify sharing a pose.
  const { staging } = props;
  if (staging !== before.staging && (
    staging.bodies.length !== before.staging.bodies.length ||
    staging.bodies.some(({ rig }, index) => rig !== before.staging.bodies[index]!.rig) ||
    !sameValue(staging, before.staging)
  )) return null;
  if (props !== before && !sameInputs(props, before)) return null;
  const next = { ...problem, props, findings: [] };
  return sameValue(beginPose(next), state.pose) ? next : null;
}

/** Structural comparison of every non-rate input field without rest-object allocations. */
function sameInputs(a: Props, b: Props): boolean {
  return (a.part === b.part || sameValue(a.part, b.part)) &&
    (a.seconds === b.seconds || sameValue(a.seconds, b.seconds)) &&
    (a.near === b.near || sameValue(a.near, b.near)) &&
    (a.costs === b.costs || sameValue(a.costs, b.costs)) &&
    (a.kept === b.kept || sameValue(a.kept, b.kept)) &&
    (a.ways === b.ways || sameValue(a.ways, b.ways)) &&
    (a.rolled === b.rolled || sameValue(a.rolled, b.rolled)) &&
    (a.tied === b.tied || sameValue(a.tied, b.tied)) &&
    (a.moved === b.moved || sameValue(a.moved, b.moved)) &&
    (a.stays === b.stays || sameValue(a.stays, b.stays)) &&
    (a.solids === b.solids || sameValue(a.solids, b.solids)) &&
    (a.tracks === b.tracks || sameValue(a.tracks, b.tracks)) &&
    (a.bases === b.bases || sameValue(a.bases, b.bases)) &&
    (a.habits === b.habits || sameValue(a.habits, b.habits)) &&
    (a.masses === b.masses || sameValue(a.masses, b.masses)) &&
    (a.reach === b.reach || sameValue(a.reach, b.reach));
}

function perform(
  props: Props,
  work?: IAutoMovieWorkObserver,
  previous?: IReading,
  save?: (reading: IReading) => void,
  layout?: typeof preparePoseRig,
  ground?: IGroundReuse,
): ReturnType<typeof solvePose> {
  const reused = props.rounds === 0 && previous !== undefined
    ? reuse(props, previous)
    : null;
  // A rate query that failed the identity check starts from a fresh problem.
  const base: IPoseProblem = reused ?? stateProblem(props, props.rounds === 0 ? undefined : layout, ground);
  const problem = work ? { ...base, work } : base;
  // Only the prepared play owns immutable inputs. Keep the last distance
  // query off the base saved for a later rate request.
  const searched: ISolvedSteps = reused === null
    ? searchPose(save && !previous && !work && base.ground.clearance && props.rounds > 0
      ? { ...base, keptClearance: { last: null } }
      : problem)
    : { state: previous!.state, rounds: 0, stopped: "settled", eased: true };
  const { rounds } = searched;
  const pose: IAutoMovieResolvedPose = turnNearer(problem, searched.state.pose);
  const turned: IPoseState = pose === searched.state.pose
    ? searched.state
    : readState(problem, pose, undefined, true);
  const state: IPoseState = compareMisses(turned.misses, searched.state.misses, 0) < 0
    ? searched.state
    : turned;
  const eased: boolean = searched.eased && state === searched.state;

  const meets: boolean = state.misses.every(({ most }) => most <= 1);
  const rests: boolean = meets && eased;
  // Only a settled pose supplies reaction loads for the position report.
  const hold: IPoseHold = rests
    ? holdPose(problem, state)
    : {
        rows: [],
        pressed: new Int8Array(problem.freedoms.length),
        ...boundFlags(problem.freedoms, state.box),
      };

  const wishes: boolean = state.misses.every(
    ({ most }, rank: number): boolean => most <= 1 || (problem.ranks[rank]!.phase > 0 && !isWished(problem.ranks[rank]!)),
  );
  const stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"] = wishes
    ? "settled"
    : searched.stopped;
  const answers = answerPose(problem, state, searched.stopped);
  const rated = rateOfPose(problem, state, hold, rests);
  if (
    save &&
    meets &&
    state.findings.length === 0 &&
    problem.findings.length === 0
  )
    save({ problem: base, state });
  const selected = problem.bodies.length > 1 ? new Set(problem.bodies.map(({ body }) => body)) : null;
  return answerWith(
    {
      pose: {
        bodies: rated.pose.bodies.filter(({ body }) =>
          selected ? selected.has(body) : problem.bodies[0]?.body === body,
        ),
      },
      answers: [...answers, ...rated.answers],
      limits: listLimits(state, hold, answers),
      rounds,
      stopped,
      eased: eased && rated.settled,
      ...(rated.yields.length === 0 ? {} : { yields: Int32Array.from(rated.yields) }),
      ...(rated.freeRates === undefined ? {} : { freeRates: rated.freeRates }),
      ...(rated.rateTies === undefined ? {} : { rateTies: rated.rateTies }),
    },
    [...problem.findings, ...state.findings],
  );
}
