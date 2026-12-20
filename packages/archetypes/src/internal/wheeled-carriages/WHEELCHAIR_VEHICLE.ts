import type { IAutoMovieModelDeclaration, IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";

/** Half the selected rear wheel diameter, in metres. */
const RADIUS = {
  operator: "/",
  left: { dimension: "wheelDiameter" },
  right: 2,
} as const;

/**
 * The chair's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the chair's entity): a differential
 * vehicle, its root on the rear axle's line, its two rear wheels rolling their
 * own paths about the axle's turn centre on their spins.
 */
export const WHEELCHAIR_VEHICLE: IAutoMovieModelDeclaration.INode<IAutoMovieModelVehicle.IDifferential<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
>, AutoMovieArchetypeWheelchair.Dimension> = {
  type: "differential",
  rear: { along: "z", from: "leftSpin" },
  wheels: [
    { spin: "leftSpin", radius: RADIUS },
    { spin: "rightSpin", radius: RADIUS },
  ],
};
