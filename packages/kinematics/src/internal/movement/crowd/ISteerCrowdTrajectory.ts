import { AutoMoviePhysicsTrajectory as Physics } from "@automovie/physics";

export type ISteerCrowdTrajectory = Pick<
  Physics.IFixed,
  "times" | "at" | "slice"
>;
