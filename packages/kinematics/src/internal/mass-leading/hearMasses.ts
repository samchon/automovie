import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { prepareActivity } from "../frame-moving/prepareActivity";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { placeMasses } from "./placeMasses";
import { placesRoot } from "./placesRoot";
import { prepareCentreRank } from "./prepareCentreRank";
import { prepareMassRecords } from "./prepareMassRecords";

/**
 * Tell the poses that give a root its place where the mass of their body really is, if it misses them.
 *
 * A pose stands over its contacts at rest, and the centre that it finds is wanted of the mass. What the
 * supports bear before and behind it may bring the mass beside that centre. The root goes aside with it, and
 * no joint lies between a root and its place to make up for that. A pose that hears where the mass is
 * leans over it and leaves the root where it is stated. Everything else that a pose asks for has joints
 * between it and the root, and these are corrected behind the mass.
 *
 * @param movement The movement with its masses moved.
 * @param held What stood against the places that were wanted of them.
 * @param targets The poses from which these were wanted.
 * @returns The places for each second at which such a pose is missed.
 */
export function hearMasses(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "masses">,
  held: readonly Pick<IAutoMovieStagingHeld, "statement" | "second">[],
  targets: readonly Pick<IPosedTarget, "second" | "laid">[],
): IAutoMovieStagingResult<ReadonlyMap<number, readonly AutoMovieKinematicsPoseSolve.IMassPlace[]>> {
  const { reads, schedule, staging } = timed;
  const places: Map<number, readonly AutoMovieKinematicsPoseSolve.IMassPlace[]> = new Map();
  if (!held.length || !targets.length) return { success: true, value: places };
  const rank = prepareCentreRank(timed);
  const activity = prepareActivity(staging, schedule.seconds);
  const records = prepareMassRecords(movement.masses);
  const bySecond = new Map<number, (typeof held)[number][]>();
  for (const one of held) {
    const list = bySecond.get(one.second);
    if (list) list.push(one);
    else bySecond.set(one.second, [one]);
  }
  for (const { second, laid } of targets) {
    const missed = bySecond.get(second);
    if (!missed) continue;
    const active = activity.at(second);
    const aside: readonly number[] = laid.filter(({ body, root }) =>
      root && missed.some(({ statement }) => reads.statements[statement]!.may.some((
        one,
      ) => one.body === body && one.root)) &&
      (active.some((number) => placesRoot(staging.statements[number]!, body) || placesRootAlone(timed, body, number)) ||
        missed.some(({ statement }) => {
          const { statement: wish, frames } = staging.statements[statement]!;
          if (!active.includes(statement) || wish.type !== "goal" || wish.aim.type !== "frame") return false;
          const own = frames[1]!;
          return own.type === "fixed" && own.body === body && own.link > 0 &&
            inTransfer(movement, body, second);
        })),
    ).map(({ body }) => body);
    if (aside.length === 0) continue;
    const there: ReturnType<typeof placeMasses> = placeMasses(
      timed,
      movement,
      second,
      true,
      rank,
      undefined,
      records(second),
    );
    if (!there.success) return there;
    places.set(
      second,
      there.value.filter(({ bodies }) =>
        aside.some((body) => bodies.includes(body)),
      ),
    );
  }
  return { success: true, value: places };
}

/** During a transfer the centre need not stand over the intermediate support. */
function inTransfer(
  { masses }: Pick<IMovement, "masses">,
  body: number,
  second: number,
): boolean {
  const own = masses.filter((one) => one.leads && one.bodies.includes(body));
  const at = own.find(({ interval }) => interval.start <= second && second < interval.end);
  if (!at || at.load === null || !at.bearing.length) return false;
  const { bearing } = at;
  const changes = (one: IMovement.IMass) => one.load !== null &&
    one.bearing.some((number) => !bearing.includes(number));
  return own.some((one) => one.interval.end <= second && changes(one)) &&
    own.some((one) => one.interval.start > second && changes(one));
}
