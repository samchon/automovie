/**
 * A standing jump's timing, seconds, shared by the scenes' leaps, saltos and
 * dives: `push` is the 672 ms of a measured countermovement to take-off
 * (Ferreira et al. 2023, Int J Exerc Sci 16(4):1038, Table 2), and `recover`
 * is a landing's recovery to standing, provisional, as no study backs it.
 */
export const TAKE_OFF: Readonly<{ push: number; recover: number }> = {
  push: 0.672,
  recover: 0.6,
};
