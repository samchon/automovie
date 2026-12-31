import type { IAutoMovieRigCouplingSum } from "@automovie/interface";
import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** Two external gears turn in opposite directions. */
export function declareCouplingGear(pair: AutoMovieArchetypeCoupling.IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
  return {
    type: "sum", id: pair.id,
    terms: [
      { coordinate: { of: pair.follower }, factor: drivenTeeth, count: true },
      { coordinate: { of: pair.leader }, factor: driverTeeth, count: true },
    ],
    range: { least: 0, most: 0 },
  };
}
