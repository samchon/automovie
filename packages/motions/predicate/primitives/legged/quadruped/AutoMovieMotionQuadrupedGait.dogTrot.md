# src/primitives/legged/quadruped/AutoMovieMotionQuadrupedGait.ts#AutoMovieMotionQuadrupedGait.dogTrot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Primitive `AutoMovieMotionQuadrupedGait.dogTrot` declares a single-gait absolute-scaling trot table using Choi et al. (2021) Table 1 timing (`2.69 m/s`, `0.57 s` stride, `0.23 s` fore stance, `0.21 s` hind stance) and synchronized diagonal touchdown phases with the author's excursions, `reference` and `follow`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns a literal `ITable` record combining `LIMBS`, the cited single-row timing entry, fixed diagonal phases (`0`, `0.5`, `0.5`, `0`) and the caller's pose fields; all stride scheduling, stance timing and limb kinematics are computed by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"dog trot carries diagonal contact times into the posed export interval"` in `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts` compiles `AutoMovieMotionQuadrupedGait.dogTrot` through `leggedFootfalls` and `leggedMove` on a 20 m course at 2.69 m/s, verifying the `"trot"` gait label, 0.57 s stride period, synchronized `leftFore`/`rightHind` onset, 0.23 s fore and 0.21 s hind stances, and advancing rig poses.
