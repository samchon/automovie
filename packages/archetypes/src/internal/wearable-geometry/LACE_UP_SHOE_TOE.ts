/**
 * Where the toe's sections stand, as shares of the toe's depth ahead of the
 * ball, with the share of the ball's width that the sole's ellipse has there.
 */
export const LACE_UP_SHOE_TOE = [0, 0.5, 0.8, 0.95].map((ahead) => ({
  ahead,
  wide: Math.sqrt(1 - ahead * ahead),
}));
