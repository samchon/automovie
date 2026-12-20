import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type { AutoMovieGeometryKinematicsTypes } from "../../kinematics/forward/AutoMovieGeometryKinematicsTypes";
import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieQuaternion,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHingedArmBranch } from "../hinged-arm-fit/IHingedArmBranch";
import type { IHingedArmScored } from "../hinged-arm-fit/IHingedArmScored";
import type { IHingedArmSweep } from "../hinged-arm-fit/IHingedArmSweep";
import { prepareRefineHingedSwivel } from "../hinged-arm-fit/prepareRefineHingedSwivel";

import type { IHingedSwivelBoundedBranch } from "../kinematics/hinged-swivel/IHingedSwivelBoundedBranch";
import type { IHingedSwivelBoundedSweepProps } from "../kinematics/hinged-swivel/IHingedSwivelBoundedSweepProps";
import type { IHingedSwivelBoundedSweepResult } from "../kinematics/hinged-swivel/IHingedSwivelBoundedSweepResult";
import type { IHingedSwivelDeferredScore } from "../kinematics/hinged-swivel/IHingedSwivelDeferredScore";
import type { IHingedSwivelNearProps } from "../kinematics/hinged-swivel/IHingedSwivelNearProps";
import type { IHingedSwivelPoleBranch } from "../kinematics/hinged-swivel/IHingedSwivelPoleBranch";
import type { IHingedSwivelPoleSearchProps } from "../kinematics/hinged-swivel/IHingedSwivelPoleSearchProps";
import type { IHingedSwivelSweepResult } from "../kinematics/hinged-swivel/IHingedSwivelSweepResult";
import type { IHingedSwivelSweptBranch } from "../kinematics/hinged-swivel/IHingedSwivelSweptBranch";
import { firstHingedSwivelSweptCandidate } from "../kinematics/hinged-swivel/firstHingedSwivelSweptCandidate";
import { prepareBoundedHingedSwivelSweep } from "../kinematics/hinged-swivel/prepareBoundedHingedSwivelSweep";
import { prepareHingedSwivelAhead } from "../kinematics/hinged-swivel/prepareHingedSwivelAhead";
import { prepareHingedSwivelNear } from "../kinematics/hinged-swivel/prepareHingedSwivelNear";
import { prepareHingedSwivelPoleSearch } from "../kinematics/hinged-swivel/prepareHingedSwivelPoleSearch";
import { prepareHingedSwivelSweep } from "../kinematics/hinged-swivel/prepareHingedSwivelSweep";
import { readExactHingedSwivelDeviation } from "../kinematics/hinged-swivel/readExactHingedSwivelDeviation";
import { readHingedSwivelSecondKey } from "../kinematics/hinged-swivel/readHingedSwivelSecondKey";
import { settleHingedSwivelScore } from "../kinematics/hinged-swivel/settleHingedSwivelScore";

import type { IHingedArmSolve } from "../two-bone-reach/IHingedArmSolve";
import type { IHingedArmArticulationOpening } from "./IHingedArmArticulationOpening";
import type { IHingedArmArticulationPruned } from "./IHingedArmArticulationPruned";
import type { IHingedArmArticulationSweepResult } from "./IHingedArmArticulationSweepResult";
import type { IPlacedEdge } from "./IPlacedEdge";
import { SWIVEL_EDGE_BISECTIONS } from "./SWIVEL_EDGE_BISECTIONS";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const HINGED_SWIVEL_REFINEMENTS = AutoMovieGeometryHingedArmSwivel.REFINEMENTS;
const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;
type IHingedArmSwivelPoseResult = AutoMovieGeometryKinematicsOperations.IHingedArmSwivelPoseResult;
const bracketedBisection = AutoMovieGeometryMath.bracketedBisection;
const shortestDegrees = AutoMovieGeometryMath.shortestDegrees;

export function prepareHingedArmArticulation(
  fixed: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationFixed,
): IHingedArmSolve {
  const better: (a: IHingedArmScored, b: IHingedArmScored) => boolean =
    prepareHingedSwivelAhead(fixed.tie);

  // The sweep, with or without the steps `excluded` refuses
  // (`hingedSwivelSwept`). With a certified bound, branch and bound gives the
  // same choice from fewer scored steps (`hingedSwivelBounded`); the
  // first-candidate certificate is the full sweep's own, so it is tested on
  // that same candidate first, and the bounded sweep decides every other
  // case, where the full sweep makes no use of the certificate either.
  const minimum: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationPropsMinimum | undefined =
    fixed.minimum;
  const certified: ((candidate: IHingedArmScored) => boolean) | undefined =
    fixed.tie === undefined && minimum !== undefined
      ? (candidate: IHingedArmScored): boolean =>
          candidate.overshoot === minimum.overshoot &&
          candidate.deviation === minimum.deviation &&
          readExactHingedSwivelDeviation(candidate) === minimum.deviation
      : undefined;
  const refine: (
    probe: (angle: number) => IHingedArmScored,
    angle: number,
  ) => IHingedArmScored = prepareRefineHingedSwivel<IHingedArmScored>(
    better,
    HINGED_SWIVEL_REFINEMENTS,
  );
  const sweepSwept: (
    branches: readonly IHingedSwivelSweptBranch<IHingedArmScored>[],
  ) => IHingedSwivelSweepResult<IHingedArmScored> =
    prepareHingedSwivelSweep<IHingedArmScored>({
      better,
      refine,
      ...(certified === undefined ? {} : { certified }),
    });
  const sweepBounded: (
    props: IHingedSwivelBoundedSweepProps<IHingedArmScored>,
  ) => IHingedSwivelBoundedSweepResult<IHingedArmScored> =
    prepareBoundedHingedSwivelSweep<IHingedArmScored>({
      better,
      refine,
      ...(fixed.tie === undefined ? {} : { tie: fixed.tie }),
    });
  const searchLeast: (
    props: IHingedSwivelPoleSearchProps<IHingedArmScored>,
  ) => IHingedArmScored | null =
    prepareHingedSwivelPoleSearch<IHingedArmScored>({
      better,
      refine,
      step: HINGED_SWIVEL_SWEEP_STEP,
    });
  const searchPole: (
    props: IHingedSwivelPoleSearchProps<IHingedArmScored>,
  ) => IHingedArmScored | null =
    prepareHingedSwivelPoleSearch<IHingedArmScored>({
      better,
      refine,
      step: HINGED_SWIVEL_SWEEP_STEP,
      ...(fixed.direct === true ? { direct: true } : {}),
    });
  const continueNear: (
    props: IHingedSwivelNearProps<IHingedArmScored>,
  ) => IHingedArmScored = prepareHingedSwivelNear<IHingedArmScored>(better);
  return <Branch = undefined>(
    props: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationProps<Branch>,
  ): IAutoMovieHingedArticulation | null => {
  // The bend branches toward the target, each stopped inside the mid joint's
  // own range (`AutoMovieGeometryHingedArmSwivel.prepare`): a hinge angle outside the range
  // stops at the nearer limit, so the effector rests on the legal shell along
  // the line to the target, as it does on the geometric shell. Of two
  // branches the one stopping nearer the target is kept; branches inside the
  // range stop nowhere and tie.
    const branched: IAutoMovieHingedArmSwivel.IStop[] | null =
    props.prepared.branches();
    if (branched === null) return null;
  // A hoisted function declaration does not see the narrowing above.
    const found: IAutoMovieHingedArmSwivel.IStop[] = branched;
    const stops: IHingedArmBranch[] = found
    .map(
      (
        stop: IAutoMovieHingedArmSwivel.IStop,
        branch: number,
      ): IHingedArmBranch => ({
        ...stop,
        branch,
      }),
    )
    .filter(
      (
        stop: IHingedArmBranch,
        index: number,
        all: IHingedArmBranch[],
      ): boolean =>
        all.findIndex(
          (other: IHingedArmBranch): boolean => other.theta === stop.theta,
        ) === index,
    );
    const shortfall: number = Math.min(
      ...stops.map((stop: IHingedArmBranch): number => stop.shortfall),
    );
  // The candidates of one branch: the chain posed at its hinge angle and a
  // swivel (`IAutoMovieHingedArmSwivel.IPreparedTarget.pose`), scored, and named by both so the chosen
  // one can seed a nearby fit.
    const prober = (
    stop: IHingedArmBranch,
    posed: IAutoMovieHingedArmSwivel.IPoseResult,
  ): ((angle: number) => IHingedArmScored) => {
      const certified: ((swivel: number) => boolean) | undefined =
      props.certify?.(posed);
      const given: Branch = props.branch?.(posed) as Branch;
      return (angle: number): IHingedArmScored => {
        const { upper, lower } = posed(angle);
        const scored: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationPropsScoreResult =
        props.score(upper, lower, angle, certified, given);
        const deferred: IHingedSwivelDeferredScore =
        settleHingedSwivelScore(scored);

      // A score that bounds its overshoot from below (`floor`) keeps the
      // overshoot itself unread until a comparison or a legality test asks
      // for it (`hingedSwivelAhead`).
        if (scored.floor !== undefined)
        return {
          upper,
          lower,
          shortfall: stop.shortfall,
          swivel: angle,
          branch: stop.branch,
          get overshoot(): number {
            return scored.overshoot;
          },
          floor: scored.floor,
          positive: scored.positive,
          deviation: scored.deviation,
          exact: deferred.exact,
          tiebreak: deferred.tiebreak,
        };

      // Every candidate has the same members, its deferred readings settled
      // where it is made (`hingedSwivelAhead.settle`), rather than a copy of
      // the score's own record.
        return {
          upper,
          lower,
          shortfall: stop.shortfall,
          swivel: angle,
          branch: stop.branch,
          overshoot: scored.overshoot,
          deviation: scored.deviation,
          exact: deferred.exact,
          tiebreak: deferred.tiebreak,
        };
      };
    };
    function sweep(
    swept: readonly IHingedArmSweep[],
    bounds: readonly ((low: number, high: number) => number)[] | null,
    excluding: boolean,
  ): IHingedArmArticulationSweepResult {
      const branches: readonly IHingedArmSweep[] = excluding
        ? swept
        : swept.map(
            (branch: IHingedArmSweep): IHingedArmSweep => ({
              ...branch,
              refused: null,
            }),
          );
      if (bounds === null) return sweepSwept(branches);
      if (certified !== undefined) {
        const opening: IHingedArmArticulationOpening =
        firstHingedSwivelSweptCandidate<IHingedArmScored>(branches);
        if (opening.candidate !== null && certified(opening.candidate))
        return { chosen: opening.candidate, skipped: opening.skipped };
      }
    // A seed the caller holds (`incumbent`), scored on its own swept branch:
    // where it is legal, its exact deviation starts the bounded visit's stop.
      let incumbent: number | undefined;
      const seed: IAutoMovieSwivelSeed | undefined = props.incumbent;
      if (seed !== undefined) {
        const on: IHingedArmSweep | undefined = branches.find(
          (branch: IHingedArmSweep): boolean => branch.branch === seed.branch,
        );
        if (on !== undefined) {
          const candidate: IHingedArmScored = on.probe(seed.swivel);
          if (candidate.overshoot === 0)
          incumbent = readExactHingedSwivelDeviation(candidate);
        }
      }
      return sweepBounded({
      ...(incumbent === undefined ? {} : { incumbent }),
      ...(props.cutoff === undefined ? {} : { cutoff: props.cutoff }),
      branches: branches.map(
        (
          branch: IHingedArmSweep,
          at: number,
        ): IHingedSwivelBoundedBranch<IHingedArmScored> => ({
          probe: branch.probe,
          steps: branch.steps,
          refined: branch.refined,
          refused: branch.refused,
          bound: bounds[at]!,
        }),
      ),
    });
    }
  // A chosen candidate's result, with its own branch's shortfall when continued.
  // The caller reads the answer's branch at its swivel once (`IProps.chosen`).
    function answer(
    chosen: IHingedArmScored,
    at: number = shortfall,
  ): IAutoMovieHingedArticulation {
      props.chosen?.(
        props.prepared.pose(found[chosen.branch]!.theta),
        chosen.swivel,
      );
      return {
      upper: chosen.upper,
      lower: chosen.lower,
      overshoot: chosen.overshoot,
      shortfall: at,
      swivel: chosen.swivel,
      branch: chosen.branch,
      deviation: readExactHingedSwivelDeviation(chosen),
      ...(fixed.tie === undefined
        ? {}
        : { second: readHingedSwivelSecondKey(chosen) }),
    };
    }

  // A placed pole (`IProps.placed`) is the answer where it is legal, and
  // otherwise the legal swivel nearest it: the mid joint keeps as close to
  // the place the law's own search chose as the ranges and obstructions
  // allow (Tolani, Goswami and Badler 2000, section 3.2.4), instead of the
  // sweep's best swivel anywhere, which leaves the place for the far side
  // and snaps back when the place turns legal again.
    function legal(candidate: IHingedArmScored): boolean {
      return (
      candidate.overshoot === 0 &&
      (props.met === undefined || props.met(candidate.upper, candidate.lower))
    );
    }
  // The legal swivel nearest `to` walking from `from` along the shorter
  // turn: `to` itself where every step is legal, the legality edge, found by
  // bisection, where a step is not; null where `from` itself is not legal.
    function walkToward(
    probe: (angle: number) => IHingedArmScored,
    from: number,
    to: number,
  ): IPlacedEdge | null {
      if (!legal(probe(from))) return null;
      const turn: number = to - from - 360 * Math.round((to - from) / 360);
      const sign: number = turn < 0 ? -1 : 1;
      const length: number = Math.abs(turn);
      let inside: number = 0;
      for (
      let d: number = HINGED_SWIVEL_SWEEP_STEP;
      inside < length;
      d += HINGED_SWIVEL_SWEEP_STEP
    ) {
        const reach: number = Math.min(d, length);
        if (legal(probe(from + sign * reach))) {
          inside = reach;
          continue;
        }
        inside = bracketedBisection(
          (turned: number): boolean => legal(probe(from + sign * turned)),
          inside,
          reach,
          (reach - inside) * powBinary64(2, 0.5 - SWIVEL_EDGE_BISECTIONS),
          "lower",
        );
        break;
      }
      return {
        candidate: probe(from + sign * inside),
        distance: length - inside,
      };
    }

  // The least overshoot of a cold fit no swivel can make legal, or null
  // where the caller's analysis does not certify that or give the starts:
  // on each swept branch, the best of the swivels at which a limit is least
  // violated (`least`) starts a local search of the full score
  // (`hingedSwivelPole`, with nothing refused, since everything is), and the
  // better branch result is the answer.
    function leastOvershoot(
    swept: readonly IHingedArmSweep[],
  ): IHingedArmScored | null {
      const least:
      | ((
          upper: (swivel: number) => IAutoMovieQuaternion,
        ) => readonly number[] | null)
      | undefined = props.least;
      if (least === undefined || props.excluded === undefined) return null;
      if (
      !swept.every((branch: IHingedArmSweep): boolean =>
        branch.refused!(0, 360),
      )
    )
      return null;
      const starts: number[] = [];
      for (const branch of swept) {
        const swivels: readonly number[] | null = least(
          (angle: number): IAutoMovieQuaternion => branch.posed(angle).upper,
        );
        if (swivels === null || swivels.length === 0) return null;
        let best: IHingedArmScored | null = null;
        for (const angle of swivels) {
          const candidate: IHingedArmScored = branch.probe(angle);
          if (best === null || better(candidate, best)) best = candidate;
        }
        starts.push(best!.swivel);
      }
      return searchLeast({
      branches: swept.map(
        (
          branch: IHingedArmSweep,
        ): IHingedSwivelPoleBranch<IHingedArmScored> => ({
          probe: branch.probe,
          refused: null,
        }),
      ),
      pole: (at: number): number | null => starts[at] ?? null,
    });
    }

  // A continued fit refines its seed on the seed's branch alone.
    if (props.near !== undefined) {
      const near: IAutoMovieSwivelNear = props.near;
      if (near.tolerance <= 0)
      throw new Error("A continued fit needs a positive tolerance");
      const branch: number = Math.min(near.branch, found.length - 1);
      const stop: IHingedArmBranch = { ...found[branch]!, branch };
      const posed: (
      swivel: number,
    ) => IHingedArmSwivelPoseResult = props.prepared.pose(stop.theta);

    // A continued placed fit answers at its pole where the pole is legal,
    // and otherwise follows it from the seed within the legal interval the
    // seed lies in, stopping at that interval's edge: the elbow holds the
    // edge it reached while the pole crosses a refused arc, rather than
    // leaving for the far side (Tolani, Goswami and Badler 2000, section
    // 3.2.4, the feasible swivel nearest the desired one). A seed no longer
    // legal is refined as any other.
      if (fixed.placed === true && props.pole !== undefined) {
        const target: number | null = props.pole(posed);
        const probe: (angle: number) => IHingedArmScored = prober(stop, posed);
        if (target !== null) {
          const at: IHingedArmScored = probe(target);
          if (legal(at)) return answer(at, at.shortfall);
        }
        const followed: IPlacedEdge | null =
        target === null ? null : walkToward(probe, near.swivel, target);
        if (followed !== null)
        return answer(followed.candidate, followed.candidate.shortfall);
      }

    // The search is centred on the admissible swivel nearest the seed where
    // the caller knows it (`nearest`), taken in the seed's own turn: the
    // seed itself while it stays admissible. A closed-form candidate inside
    // that bracket answers when legal and met (`hingedSwivelNear`); the
    // start is refined otherwise.
      const nearestSwivel: number | null =
      props.nearest === undefined ? null : props.nearest(posed, near.swivel);
      const delta: number =
      nearestSwivel === null
        ? 0
        : shortestDegrees(nearestSwivel - near.swivel);
      const met:
      | ((
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
        ) => boolean)
      | undefined = props.met;
      const seeded: IHingedArmScored = continueNear({
      probe: prober(stop, posed),
      near,
      ...(delta === 0 ? {} : { start: near.swivel + delta }),
      ...(props.closed !== undefined &&
      fixed.tie === undefined &&
      fixed.minimum === undefined
        ? { closed: props.closed(posed) }
        : {}),
      ...(met === undefined
        ? {}
        : {
            met: (candidate: IHingedArmScored): boolean =>
              met(candidate.upper, candidate.lower),
          }),
    });
      return answer(seeded, seeded.shortfall);
    }

  // The branches every later stage reads: those of the least shortfall, each
  // with its poser, scorer and certified refusal. The steps a pruned sweep
  // scores stand in the branch's own lists, where the full sweep that may
  // follow reads them.
    const swept: readonly IHingedArmSweep[] = stops
    .filter((stop: IHingedArmBranch): boolean => stop.shortfall === shortfall)
    .map((stop: IHingedArmBranch): IHingedArmSweep => {
      const posed: (
        swivel: number,
      ) => IHingedArmSwivelPoseResult = props.prepared.pose(
        stop.theta,
      );
      return {
        branch: stop.branch,
        posed,
        probe: prober(stop, posed),
        steps: [],
        refined: [],
        refused:
          props.excluded?.(
            (angle: number): IAutoMovieQuaternion => posed(angle).upper,
          ) ?? null,
      };
    });

  // The feasible swivels of the root joint are the intervals its limits
  // leave (Tolani, Goswami and Badler 2000, section 3.2.3), and the caller's
  // certified refusal (`excluded`) is their complement in closed form. Where
  // it refuses every swivel of every swept branch, no candidate is legal and
  // the answer is the least overshoot: searched for locally from the best of
  // the swivels at which each limit is least violated (`least`), instead of
  // by the sweep, which would score every step to find the same basin.
    const infeasible: IHingedArmScored | null = leastOvershoot(swept);
    if (infeasible !== null) return answer(infeasible);

  // The closed-form candidates (`closed`): where a requested term is met only
  // at isolated swivels, those swivels are the whole admissible set, so the
  // best of them, legal and met, is the answer with no search (the analytic
  // swivel of Tolani, Goswami and Badler 2000). A continued fit refines its
  // seed first: where a term is met over an interval of swivels (an arm's
  // rotation under its forearm's twist), the candidate nearest the hint is
  // not the one nearest the fit being continued. Anything less falls through.
    if (
    props.closed !== undefined &&
    fixed.tie === undefined &&
    fixed.minimum === undefined
  ) {
      let best: IHingedArmScored | null = null;
      for (const branch of swept) {
        for (const angle of props.closed(branch.posed) ?? []) {
          const candidate: IHingedArmScored = branch.probe(angle);
          if (best === null || better(candidate, best)) best = candidate;
        }
      }
      if (
      best !== null &&
      best.overshoot === 0 &&
      (props.met === undefined || props.met(best.upper, best.lower))
    )
      return answer(best);
    }

  // The pole start (`hingedSwivelPole`): a legal result is the answer; an
  // overshoot left (range or obstruction) or no side falls to the sweep.
    const unmet:
    | ((
        posed: (swivel: number) => IHingedArmSwivelPoseResult,
      ) => boolean)
    | undefined = props.unmet;
    if (
    props.pole !== undefined &&
    fixed.tie === undefined &&
    fixed.minimum === undefined &&
    !(
      props.met !== undefined &&
      unmet !== undefined &&
      swept.every((branch: IHingedArmSweep): boolean => unmet(branch.posed))
    )
  ) {
    // A placed pole (`IProps.placed`) is the answer where it is legal, as a
    // continued placed fit's is: the pole itself on each branch, the better
    // of the legal ones, before any local search walks from it. The pole
    // search below would follow the score downhill from a legal pole and
    // leave the place the law's own search chose for one the score prefers,
    // the hand's rotation among it, which that search already weighed.
      if (fixed.placed === true) {
        let held: IHingedArmScored | null = null;
        for (const branch of swept) {
          const target: number | null = props.pole(branch.posed);
          if (target === null) continue;
          const at: IHingedArmScored = branch.probe(target);
          if (legal(at) && (held === null || better(at, held))) held = at;
        }
        if (held !== null) return answer(held);
      }
      const poleOf: NonNullable<typeof props.pole> = props.pole;
      const poled: IHingedArmScored | null = searchPole({
        branches: swept,
        pole: (at: number): number | null => poleOf(swept[at]!.posed),
      });
      if (
      poled !== null &&
      poled.overshoot === 0 &&
      (props.met === undefined || props.met(poled.upper, poled.lower))
    )
      return answer(poled);

    // A placed pole not legal where it lies is answered at the legal swivel
    // nearest it on any branch: each branch walked out from its pole both
    // ways, the nearest edge kept, the better candidate on a tie.
      if (fixed.placed === true) {
        let nearest: IPlacedEdge | null = null;
        for (const branch of swept) {
          const target: number | null = props.pole(branch.posed);
          if (target === null) continue;
          for (const sign of [1, -1]) {
          // The walk starts at the far side of the pole and comes back to
          // it: the first legal step from the far side is the start, and
          // the edge toward the pole the candidate.
            for (
            let d: number = HINGED_SWIVEL_SWEEP_STEP;
            d <= 180;
            d += HINGED_SWIVEL_SWEEP_STEP
          ) {
              if (
              nearest !== null &&
              d - HINGED_SWIVEL_SWEEP_STEP > nearest.distance
            )
              break;
              const from: number = target + sign * d;
              const edge: IPlacedEdge | null = walkToward(
                branch.probe,
                from,
                target,
              );
              if (edge === null) continue;
              if (
              nearest === null ||
              edge.distance < nearest.distance - 1e-9 ||
              (Math.abs(edge.distance - nearest.distance) <= 1e-9 &&
                better(edge.candidate, nearest.candidate))
            )
              nearest = edge;
              break;
            }
          }
        }
        if (nearest !== null) return answer(nearest.candidate);
      }
    }

  // Pruned, the sweep is the full one whenever it finds a legal candidate;
  // otherwise the full sweep decides.
    const bounds: readonly ((low: number, high: number) => number)[] | null =
    props.bound === undefined
      ? null
      : swept.map(
          (branch: IHingedArmSweep): ((low: number, high: number) => number) =>
            props.bound!(
              (angle: number): IAutoMovieQuaternion =>
                branch.posed(angle).upper,
              branch.posed,
            ),
        );
    const pruned: IHingedArmArticulationPruned = sweep(
      swept,
      bounds,
      props.excluded !== undefined,
    );
    if (props.cutoff !== undefined && bounds !== null) {
      if (pruned.chosen === null || pruned.chosen.overshoot > 0) return null;
      return answer(pruned.chosen);
    }
    const chosen: IHingedArmScored | null =
    pruned.chosen !== null &&
    (pruned.chosen.overshoot === 0 || !pruned.skipped)
      ? pruned.chosen
      : sweep(swept, bounds, false).chosen;
  // `branches` is never empty and the full sweep scores 360 candidates, so
  // `chosen` is assigned by here.
    return answer(chosen!);
  };
}
