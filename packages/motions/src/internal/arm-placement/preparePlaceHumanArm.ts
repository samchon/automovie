import type {
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { preparePlaceHumanArmGeometry } from "./preparePlaceHumanArmGeometry";
import { prepareResolveHumanArmChain } from "./prepareResolveHumanArmChain";

/**
 * The arm placed in a frame.
 * Parameter setup: The arm.
 * Parameter surface: Whether to place the collider probes too.
 * Returns: The stage of the frame, whose reader gives the arm placed at the
 * coordinates.
 */
export function preparePlaceHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  surface: boolean = true,
): (
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
) => (c: readonly number[]) => IAutoMovieMotionHumanArmGeometry.IPlaced {
  const geometry = preparePlaceHumanArmGeometry(setup, surface);
  const resolve = prepareResolveHumanArmChain(setup);
  return (at: IAutoMovieMotionHumanArmGeometry.IFrame) => {
    const place = geometry(at);
    const chain = resolve(at);
    return (
      c: readonly number[],
    ): IAutoMovieMotionHumanArmGeometry.IPlaced => place(chain(c));
  };
}
