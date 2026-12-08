import type { AutoMovieHumanSide } from "@automovie/interface";

import { mirrorHumanArmRefusal } from "../../bone-symmetry/mirrorHumanArmRefusal";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import { mirrorHumanArmTrajectory } from "../mirrorHumanArmTrajectory";
import {
  prepareHumanArmTrajectoryContext,
} from "../prepareHumanArmTrajectoryContext";
import { readHumanArmFrameGrid } from "../readHumanArmFrameGrid";
import { isHumanArmMirrorLeftFirst } from "../solver/isHumanArmMirrorLeftFirst";
import type { IHumanArmTrajectoryStretchContext } from "./IHumanArmTrajectoryStretchContext";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchKnots } from "./IHumanArmTrajectoryStretchKnots";
import type { IHumanArmTrajectoryStretchRefusal } from "./IHumanArmTrajectoryStretchRefusal";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";
import type { IReadHumanArmTrajectoryStretch } from "./IReadHumanArmTrajectoryStretch";
import { isHumanArmTrajectoryStretchAdmitted } from "./isHumanArmTrajectoryStretchAdmitted";
import { optimiseHumanArmTrajectoryStretch } from "./optimiseHumanArmTrajectoryStretch";
import { placeHumanArmTrajectoryKnots } from "./placeHumanArmTrajectoryKnots";
import { prepareSnapHumanArmTrajectory } from "./prepareSnapHumanArmTrajectory";
import { readHumanArmTrajectoryStretchPlayback } from "./readHumanArmTrajectoryStretchPlayback";
import { readHumanArmTrajectoryStretchRefusal } from "./readHumanArmTrajectoryStretchRefusal";

/*
 * One stretch of an arm trajectory solved by trajectory optimisation alone:
 * TrajOpt's penalty sequential convex optimisation on a few knots (Schulman et
 * al. 2014, Algorithm 1, `HumanArmOptimiser`), which reads the knots and the
 * intervals between them; the path played between the knots, read on the frame
 * grid, admits or refuses the solve, knots added only where the trajectory between
 * them fails, with no other start tried. It is
 * the solve `planHumanArmTrajectory` runs on a stretch its laid trajectory fails or
 * on a whole span, and the solve a caller runs on a stretch of its own trajectory
 * where the arm's closed-form fit loses its admissible swivel (`plan`).
 */

/**
 * A stretch of a caller's own arm trajectory solved by trajectory optimisation
 * alone: from each arm's given state at the stretch's first instant
 * (`IArm.rest`) to its given state at the last (`IArm.back`), or to its site
 * there where none is given, through the problem's sites and clear of what
 * its bases hold, seeded by each arm's straight interpolation in the
 * optimiser's coordinates between those states (its rest held where the end
 * is open). A caller reaches for it where its closed-form fit loses the
 * admissible swivel it continued; the stretch is one problem, solved once,
 * and refused where its frame-grid reading does not admit it.
 * Parameter read: The stretch's problem on given seconds: its first waypoint's
 * arms are their `rest`, the last's their `back` where given, every site
 * the hand's on the stretch.
 * Parameter times: The stretch's first knots' seconds, ascending, its first and
 * last instants included.
 * Returns: Each arm's trajectory, in the problem's order, and the solution.
 * When the solve's frame-grid reading does not admit
 * it, naming the worst miss.
 */
export function planHumanArmTrajectoryStretch(
  read: IReadHumanArmTrajectoryStretch,
  times: readonly number[],
): IHumanArmTrajectorySolved {
  const frames: number[] = readHumanArmFrameGrid(
    times[0]!,
    times[times.length - 1]!,
  );
  const author: IHumanArmTrajectoryProblem = read(frames);
  const flip: boolean = isHumanArmMirrorLeftFirst(author);
  const reading: IReadHumanArmTrajectoryStretch = flip
    ? (at: readonly number[]): IHumanArmTrajectoryProblem =>
        mirrorHumanArmTrajectory(read(at))
    : read;
  const problem: IHumanArmTrajectoryProblem = flip
    ? mirrorHumanArmTrajectory(author)
    : author;
  const contextOf: IHumanArmTrajectoryStretchContext = prepareHumanArmTrajectoryContext(
    problem.body,
    problem.arms.map(
      (arm: IHumanArmTrajectoryArm): AutoMovieHumanSide => arm.side,
    ),
  );
  const grid: IHumanArmTrajectoryStretchGrid = {
    reading,
    contextOf,
    grid: frames,
    fine: contextOf(problem),
  };
  const from: IHumanArmTrajectoryStretchKnots = placeHumanArmTrajectoryKnots(
    grid,
    prepareSnapHumanArmTrajectory(frames)(times),
  );
  const c: IHumanArmTrajectoryModelContext = from.context;
  const span: number = c.times[c.n - 1]! - c.times[0]!;
  const seed: number[][][] = c.rest.map(
    (rest: number[], a: number): number[][] =>
      c.times.map((t: number): number[] => {
        const u: number = c.open ? 0 : (t - c.times[0]!) / span;
        return rest.map(
          (v: number, d: number): number => v + (c.back[a]![d]! - v) * u,
        );
      }),
  );
  const solved: IHumanArmTrajectoryStretchSolution = optimiseHumanArmTrajectoryStretch(
    grid,
    from,
    seed,
  );
  if (isHumanArmTrajectoryStretchAdmitted(solved)) return readHumanArmTrajectoryStretchPlayback(solved);
  const { refusal }: IHumanArmTrajectoryStretchRefusal = readHumanArmTrajectoryStretchRefusal(
    grid,
    solved,
  );
  throw flip ? mirrorHumanArmRefusal(refusal) : refusal;
}
