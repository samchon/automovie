import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { IMovement } from "../internal/leg-solving/IMovement";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type * as iLooseCourse from "../internal/loose-running/ILooseCourse";
import type * as iLooseLeg from "../internal/loose-running/ILooseLeg";
import type * as iLooseRequest from "../internal/loose-running/ILooseRequest";
import type * as iLooseRun from "../internal/loose-running/ILooseRun";
import { moverOfLoose } from "../internal/loose-running/moverOfLoose";
import { stiffLoose } from "../internal/loose-running/stiffLoose";
import { stopLoose } from "../internal/loose-running/stopLoose";
import type { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

/** End the runs of loose things at a second, and hold still what is not run. */
export namespace AutoMovieKinematicsLooseStopping {
  /** How loose things that are run together have moved in one leg and behind it. */
  export type ILooseCourse = iLooseCourse.ILooseCourse;

  /** The runs of one request of loose things in one leg. */
  export type ILooseLeg = iLooseLeg.ILooseLeg;

  /** Loose things that are run together, with what they wait for and what waits for them. */
  export type ILooseRequest = iLooseRequest.ILooseRequest;

  /**
   * The movement of one request of loose things from one second to a later one.
   *
   * Numbers of statements and bodies are those of the reading that it was run with.
   */
  export type ILooseRun = iLooseRun.ILooseRun;

  /**
   * Let everything that moves by itself have a run that ends at a second.
   *
   * A later run goes on from the end of an earlier one and never from its middle, so what lies across
   * the second is run again up to it. What is played before the second is then the run that ends there.
   * Each stopped run carries its own findings alongside the available curves, so a caller that keeps
   * the original course instead also keeps only the original findings.
   *
   * @param movement The movement. What leads the runs is finished in it up to the second.
   * @param requests The requests of the plan.
   * @param begun The key of the moment that began the leg, or `null` at the begin of the staging.
   */
  export function stop(
    timed: ITimed,
    movement: Pick<IMovement, "pieces">,
    loose: readonly ILooseCourse[],
    requests: readonly ILooseRequest[],
    second: number,
    begun: string | null,
  ): readonly ILooseCourse[] {
    return stopLoose(timed, movement, loose, requests, second, begun);
  }

  /**
   * Let every part that should move by itself stay in its rest shape on the root of its body.
   *
   * A motion has to tell where the points of such a part are. As long as nobody works that out,
   * the part goes with its body as if it were stiff.
   */
  export function stiffen(
    staging: IAutoMovieResolvedStaging,
    schedule: Pick<IAutoMovieResolvedSchedule, "seconds">,
  ): readonly AutoMovieKinematicsMotionWriting.ILoose[] {
    return stiffLoose(staging, schedule);
  }

  /**
   * Tell what moves a part: a simulation, the lag behind what carries it, or, for loose joints, the pose of its body.
   *
   * It is decided by what the author asks and states about a loose part, and by nothing of the
   * movement. A part counts as simulated if it is simulated at any second of its life.
   * A sheet can follow by its lag until a fitted support begins or a statement requires forces.
   * A whole body is always
   * simulated here, and so are joints that a change releases.
   */
  export function moverOf(
    timed: Pick<ITimed, "staging" | "schedule">,
    part: AutoMoviePhysicsLooseSimulation.IPart,
  ): AutoMoviePhysicsLooseFollowing.IChosen["by"] {
    return moverOfLoose(timed, part).by;
  }
}
