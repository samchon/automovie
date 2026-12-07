/**
 * The narrowest span between two readings of the whole body, seconds: 1/60 s. Body kinematics are
 * low-pass filtered at about 6 Hz (Winter, Biomechanics and Motor Control of
 * Human Movement, 4th ed., ch. 2), so readings at 60 Hz resolve them at five
 * times their Nyquist rate and a closer key resolves nothing further.
 */
export const HUMAN_KEY_FINEST: number = 1 / 60;
