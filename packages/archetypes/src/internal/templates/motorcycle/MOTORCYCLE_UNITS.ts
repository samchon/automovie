import type { AutoMovieModelUnit } from "@automovie/interface";

import type { MotorcycleDimension } from "./MotorcycleDimension";

export const MOTORCYCLE_UNITS: Readonly<Record<MotorcycleDimension, AutoMovieModelUnit>> = {
  seatHeight: "m", wheelbase: "m", width: "m", wheelDiameter: "m", frontWheelDiameter: "m",
  tyreWidth: "m", frontTyreWidth: "m", rake: "degrees", trail: "m", groundClearance: "m",
  gripDiameter: "m", footrestHeight: "m", seatWidth: "m", seatDepth: "m", pegRadius: "m",
  forkRise: "m", forkBack: "m", bodyWidth: "m", tyreGap: "m", seatBack: "m",
  steeringLock: "degrees", lean: "degrees", pegAhead: "m", pegLength: "m", boardWidth: "m",
  shieldThickness: "m", pedestal: "m", rimDiameter: "m", frontRimDiameter: "m", rimDepth: "m",
  hubDiameter: "m", spokeDiameter: "m", axleDiameter: "m", seatThickness: "m", boardThickness: "m",
  forkTube: "m", frameTube: "m", headTube: "m", stemShown: "m", shieldGap: "m", gripLength: "m", mass: "kg",
};
