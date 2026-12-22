import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing as Bearing,
} from "@automovie/interface";

/** The borne region that a hold closes on or under, null for a hold that leaves the borne body out. */
export function gripRegion(grip: Bearing.ICoupleGrip): AutoMovieHumanoidRegion | null {
  return grip.type === "borne" ? grip.region : grip.at ?? null;
}
