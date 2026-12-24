import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BENCH_UNITS: Readonly<
  Record<AutoMovieArchetypeBench.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  leg: "m",
  pad: "m",
  inset: "m",
  seat: "m",
  height: "m",
  mass: "kg",
  back: "m",
  gap: "m",
  axle: "m",
  tube: "m",
  backInset: "m",
  seatInset: "m",
  frontFoot: "m",
  rearFoot: "m",
  front: "m",
  rear: "m",
  prop: "m",
  propFoot: "m",
  incline: "degrees",
  decline: "degrees",
  tilt: "degrees",
  padMass: "kg",
  rollerLength: "m",
  rollerDiameter: "m",
  rollerHeight: "m",
  rollerReach: "m",
  drop: "m",
  backNose: "m",
  seatNose: "m",
  behindAxle: "m",
  fall: "m",
  dip: "degrees",
};
