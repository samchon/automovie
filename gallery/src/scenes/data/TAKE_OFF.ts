/**
 * A standing jump's timing, seconds, shared by the scenes' leaps, saltos and
 * dives. `push` is the 672 ms of a measured countermovement to take-off
 * (Ferreira et al. 2023, Int J Exerc Sci 16(4):1038, Table 2). `recover` is
 * how long the scenes' performers take from a landing back to standing: a
 * choice of staging, quick for a jumper who goes on at once.
 */
export const TAKE_OFF: Readonly<ITakeoffTiming> = {
  push: 0.672,
  recover: 0.6,
};

interface ITakeoffTiming {
  push: number;
  recover: number;
}
