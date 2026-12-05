import type { IAutoMovieMotionChain } from "@automovie/interface";

import { AutoMovieEngineMotionChain } from "../../motion/AutoMovieEngineMotionChain";
import type { ILink } from "./ILink";
import type { IReachBinding } from "./IReachBinding";
import { admitBudget } from "./admitBudget";
import { admitChain } from "./admitChain";
import { prepareHeld } from "./prepareHeld";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";

/** Admit a reach chain and its solver, and bind the chain once. */
export function prepareReachBinding(
  props: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver">,
): IReachBinding {
  admitChain(props.chain);
  if (props.solver.type === "twoBone") {
    if (props.chain.length !== 2)
      throw new RangeError(
        `A two-bone reach needs exactly two links, not ${props.chain.length}`,
      );
  } else admitBudget(props.solver);
  const links: readonly ILink[] = props.chain.map(prepareLink);
  return {
    held: prepareHeld(links),
    reacher: prepareReacher(links, prepareSegments(links, props.point)),
    tolerance:
      props.solver.type === "twoBone"
        ? AutoMovieEngineMotionChain.REACH_TOLERANCE
        : props.solver.tolerance,
  };
}
