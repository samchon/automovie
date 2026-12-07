import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IFlightMatArrival } from "./IFlightMatArrival";

export const FLIGHT_MAT_LAND_BONES: Readonly<Record<IFlightMatArrival["land"], readonly AutoMovieHumanoidBone[]>> = {
  back: ["hips", "spine", "chest", "upperChest"],
  chest: ["spine", "chest", "upperChest"],
  feet: ["leftFoot", "leftToes", "rightFoot", "rightToes"],
};
