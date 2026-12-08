/**
 * A golf ball's rolling resistance on a green: the USGA Stimpmeter releases the
 * ball at 1.83 m/s, and a medium green of 10 ft (3.05 m) gives mu = v^2 / (2 g
 * S), about 0.056.
 */
export const SPHERICAL_BALL_GREEN: number = 1.83 ** 2 / (2 * 9.80665 * 3.05);
