import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";
import type { IMovement } from "./IMovement";
import type { IRollingPlan } from "./IRollingPlan";
import type { ITimed } from "./ITimed";
import { carryRoots } from "./carryRoots";
import { foldAll } from "./foldAll";
import { keepHolders } from "./keepHolders";
import { keepLocks } from "./keepLocks";
import { keepRanges } from "./keepRanges";
import { layAdded } from "./layAdded";
import { layJoints } from "./layJoints";
import { layRolling } from "./layRolling";
import { layRuns } from "./layRuns";
import { overlayAdded } from "./overlayAdded";

/**
 * Put what is stated and what was solved together as it is played.
 *
 * The joints come first, because a held thing hangs on those of its holder, and what is locked stands
 * at the value to which all of this has led it. Then each
 * root gets its place and its own correction, and the places at a change of holder are made
 * one. Last comes what rolls, because it follows from the finished ways of both sides.
 *
 * What a run of loose things has moved takes the place of all this over its seconds. Its joints lie there
 * before anything hangs on them, and its roots before and behind the seams of the holders, so that who
 * takes a body over meets it where the run has left it.
 *
 * It is the one place that lays the additions, between what is stated and what was solved. So who
 * writes a new stated curve has to know of none.
 */
export function playMovement(
  timed: ITimed,
  movement: Omit<IMovement, "pieces" | "slips">,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const added: IAddedLayer = layAdded(
    timed,
    movement.stated,
    movement.added,
    movement,
  );
  const solved: readonly IAutoMovieResolvedPieces[] = [
    ...movement.corrections,
    ...movement.raised,
  ];
  const joints: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
    passes,
    overlayAdded(movement.stated, added),
    solved.filter((one) => one.place === null),
    tolerance,
  );
  if (!joints.success) return joints;
  const stood: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepLocks(
    timed,
    keepRanges(timed, joints.value),
  );
  if (!stood.success) return stood;
  const carried: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = carryRoots(
    timed,
    layJoints(stood.value, movement.runs),
    movement.led,
  );
  if (!carried.success) return carried;
  const roots: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
    passes,
    carried.value,
    solved.filter((one) => one.place !== null),
    tolerance,
  );
  if (!roots.success) return roots;
  const free = movement.runs.map(({ run }) => ({
    pieces: run.pieces.filter(({ place }) => place !== null),
  }));
  const kept: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepHolders(
    timed,
    layRuns(roots.value, free),
    movement.led,
  );
  if (!kept.success) return kept;
  const rolled: ReturnType<typeof layRolling> = layRolling(
    timed,
    layRuns(kept.value, free),
    handOver(timed.rolling, movement),
  );
  return rolled.success
    ? {
        success: true,
        value: {
          ...movement,
          added,
          pieces: rolled.value.pieces,
          slips: rolled.value.findings,
        },
      }
    : rolled;
}

/**
 * Let a mass, or a way to a target, take over what rolling has moved.
 *
 * Their curves begin at what is there, rolling included, so nothing of it may lie on them again.
 */
function handOver(
  plan: IRollingPlan,
  { led, taken }: Pick<IMovement, "led" | "taken">,
): IRollingPlan {
  if (plan.layers.length === 0) return plan;
  return {
    ...plan,
    layers: plan.layers.map((layer): IRollingPlan.ILayer => {
      const begin: number = Math.min(
        Infinity,
        ...layer.leads.filter(({ shifts, turns }) => shifts || turns).map((
          { interval },
        ) => interval.start),
      );
      return {
        ...layer,
        taken: [
          ...layer.taken,
          ...led.flatMap(({ body, interval: { start } }) => (body === layer.body && start > begin ? [{ coordinate: -1, second: start }] : [])),
          ...taken.flatMap(({ body, coordinate, second }) =>
            body === layer.body && layer.leads.some(({ coordinates }) => coordinates.includes(coordinate)) ? [{ coordinate, second }] : [],
          ),
        ],
      };
    }),
  };
}
