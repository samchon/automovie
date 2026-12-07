import type { IAutoMovieAxisFrame } from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";
import type { ILifted } from "./ILifted";

/**
 * Prepare a rest-relative interval as clinical degrees, `sign · rig + neutral`,
 * ordered.
 */
export function prepareLifted(frame: IAutoMovieAxisFrame | undefined): ILifted {
  if (frame === undefined)
    return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval =>
      rig;
  const { sign, neutral } = frame;
  return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval => {
    const first: number = sign * rig[0] + neutral;
    const second: number = sign * rig[1] + neutral;
    return [Math.min(first, second), Math.max(first, second)];
  };
}
