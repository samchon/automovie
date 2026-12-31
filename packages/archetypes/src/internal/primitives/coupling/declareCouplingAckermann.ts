import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { ackermannWheel } from "./ackermannWheel";

/** Symmetric left and right Ackermann formula terms about the steering input. */
export function declareCouplingAckermann(
  input: AutoMovieArchetypeCoupling.IAckermann,
): AutoMovieArchetypeCoupling.IAckermannSteering {
  return {
    left: ackermannWheel(input, 1),
    right: ackermannWheel(input, -1),
  };
}
