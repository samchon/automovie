import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import { AIM_READ } from "./AIM_READ";
import type { IAimed } from "./IAimed";
import type { ILink } from "./ILink";
import type { ITurn } from "./ITurn";
import { admitBudget } from "./admitBudget";
import { admitChain } from "./admitChain";
import { aimTurn } from "./aimTurn";
import { prepareAimed } from "./prepareAimed";
import { prepareHeld } from "./prepareHeld";
import { prepareLink } from "./prepareLink";
import { prepareWeightedAim } from "./prepareWeightedAim";

/**
 * Prepares the turning of a chain so an axis fixed in its tip points at a
 * world target.
 */
export function chainPrepareAim(
  props: AutoMovieCoreMotionChain.IAimSource,
): (goal: AutoMovieCoreMotionChain.IAimGoal) => IAutoMovieMotionChain.IAimResult {
  admitChain(props.chain);
  const links: readonly ILink[] = props.chain.map(prepareLink);
  const { ray, read }: IAimed = prepareAimed(links, props.axis, props.offset);
  if (props.weights !== undefined)
    return prepareWeightedAim(links, read, props.weights, 0);
  const solver: IAutoMovieMotionChain.ISolver = props.solver ?? AIM_READ;
  admitBudget(solver);
  const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
  if (iterations === 1)
    return prepareWeightedAim(links, read, undefined, tolerance);
  const total: number = links.reduce(
    (sum: number, link: ILink): number => sum + link.reach,
    0,
  );
  const shares: number[] = links.map((link: ILink): number =>
    total > 0 ? link.reach / total : 1 / links.length,
  );
  const held: (
    base: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieQuaternion[] = prepareHeld(links);
  return (
    goal: AutoMovieCoreMotionChain.IAimGoal,
  ): IAutoMovieMotionChain.IAimResult => {
    // Start inside every limit, so the passes only ever move between
    // admitted rotations.
    const rotations: IAutoMovieQuaternion[] = held(goal.base);
    // The turn still needed after a pass is the next pass's turn, read once.
    let needed: ITurn = aimTurn(read(goal.parent, rotations), goal);
    for (
      let pass: number = 0;
      pass < iterations && needed.degrees > tolerance;
      ++pass
    ) {
      // Each link turns by its share about the world axis at its own origin;
      // its parent's frame is read after the links above it have turned.
      const about: (degrees: number) => IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.prepareAxisAngle(needed.axis);
      let frame: IAutoMovieRigidTransform = goal.parent;
      for (let i: number = 0; i < links.length; ++i) {
        const link: ILink = links[i]!;
        rotations[i] = link.spun(
          frame,
          rotations[i]!,
          about(needed.degrees * shares[i]!),
        );
        frame = link.child(frame, rotations[i]!);
      }
      needed = aimTurn(ray(frame), goal);
    }
    return { rotations, residual: needed.degrees };
  };
}
