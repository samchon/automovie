/** The lowest limits of a parameter itself, each with the curve that states it. */
export interface IStraightLimits {
  readonly speed: number;
  readonly speedTrack: number;
  readonly gain: number;
  readonly gainTrack: number;
  readonly braking: number;
  readonly brakingTrack: number;
  readonly jerk: number;
  readonly jerkTrack: number;
}
