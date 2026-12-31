import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** One wheel's Ackermann angle as a formula term over the steering input `"leader"`. */
export function ackermannWheel(
  input: AutoMovieArchetypeCoupling.IAckermann,
  side: 1 | -1,
): AutoMovieArchetypeCoupling.AckermannTerm {
  const middle: AutoMovieArchetypeCoupling.AckermannTerm = {
    type: "tan",
    of: { type: "/", left: "leader", right: input.ratio },
  };
  const offset: AutoMovieArchetypeCoupling.AckermannTerm = {
    type: "/",
    left: {
      type: "*",
      left: input.track,
      right: side,
    },
    right: { type: "*", left: input.wheelbase, right: 2 },
  };
  const correction: AutoMovieArchetypeCoupling.AckermannTerm = {
    type: "*",
    left: offset,
    right: middle,
  };
  const denominator: AutoMovieArchetypeCoupling.AckermannTerm = {
    type: "-",
    left: 1,
    right: correction,
  };
  return {
    type: "atan",
    of: { type: "/", left: middle, right: denominator },
  };
}
