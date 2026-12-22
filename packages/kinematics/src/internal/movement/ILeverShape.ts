import type { IAmplitude } from "../pendulum/IAmplitude";

/** A loaded beam that swings from rest about its pivot, as a hanging pendulum. */
export interface ILeverShape {
  readonly type: "lever";

  /** The small-angle rate of the pendulum, radians per second. */
  readonly pace: number;

  /** The cosine of half the angle from the hanging position at rest, the complementary modulus. */
  readonly share: number;
  readonly amplitude: IAmplitude;
}
