import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { readHungCord } from "./readHungCord";
import { rigidFrameLink } from "./rigidFrameLink";

/**
 * State the hanging deck under the body that a route leads over it, or say why it is none.
 *
 * The body must bear on the deck with its whole weight and nothing else may load it. So a statement
 * that brings another body or force onto the deck, or takes weight off the body, leaves the deck without
 * heights. The other grounds of the same route are no such bodies: it stands on them before and after.
 *
 * @param route The statement of the route.
 * @param onto Numbers of all bodies that the route follows.
 */
export function deckUnderWay(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly route: IAutoMovieResolvedStatement;
  readonly body: number;
  readonly onto: readonly number[];
}): AutoMovieKinematicsPathLaying.IDeck | string {
  const { passes, staging, route, body, onto } = props;
  const { gravity } = staging.staging;
  if (gravity.x !== 0 || gravity.z !== 0) return "Gravity does not act straight down, so it hangs aside.";
  const mover: number | undefined = rigidFrameLink(route.frames[0]!)?.body;
  if (mover === undefined) return "What moves is not rigid in one body, so its weight is not known.";
  const { rig } = staging.bodies[mover]!;
  // Matter that lies on a body in a layer weighs nothing.
  if (rig.rig.links.some(({ contents }) => contents?.length))
    return `The weight of ${staging.bodies[mover]!.id} changes with what fills it.`;
  const other: IAutoMovieResolvedStatement | undefined = staging.statements.find(
    (one) => one !== route && changesLoad(one, mover, body, onto),
  );
  if (other !== undefined)
    return `The ${other.statement.type} "${other.statement.id}" can change what bears on it.`;
  const hung: ReturnType<typeof readHungCord> = readHungCord({ passes, staging, body });
  return typeof hung === "string" ? hung : { id: staging.bodies[body]!.id, ...hung, mass: rig.mass };
}

/** Whether a statement can load or move the deck, or let something else bear the body that moves over it. */
function changesLoad(
  { statement: { type }, bodies, frames, sets, coordinates }: IAutoMovieResolvedStatement,
  mover: number,
  deck: number,
  onto: readonly number[],
): boolean {
  if (type === "instant" || type === "condition") return false;
  const framed: readonly (readonly number[])[] = frames.map(bodiesOfFrame);
  const named: ReadonlySet<number> = new Set([
    ...bodies,
    ...framed.flat(),
    ...sets.flatMap(({ parts }) => parts.map((part) => part.body)),
    ...coordinates.map((one) => one.body),
  ]);
  const joins: boolean = type === "relation";
  // The body itself steps on the deck and on the other grounds of its route, and goes other ways there.
  if (
    (joins || type === "path") && named.has(mover) &&
    [...named].every((one) => one === mover || onto.includes(one)) &&
    // A place of the world can bear it as well.
    !(joins && framed.some((one) => one.length === 0))
  )
    return false;
  return named.has(deck) || ((joins || type === "influence") && named.has(mover));
}
