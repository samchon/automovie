# src/primitives/legged/quadruped/AutoMovieMotionQuadrupedGait.ts#AutoMovieMotionQuadrupedGait.walk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The declaration supplies one absolute walking clock and explicit shape, follow and phase inputs. The compiler binds the animal and trajectory, times the steps and fits contacts against the ground.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The measured inputs are independent of the species chosen for a rig. Light et al. [2010](https://doi.org/10.2460/ajvr.71.9.997) report one pooled Labrador cohort across the admitted speed interval. Verdugo et al. [2013, Table 3](https://doi.org/10.1186/1746-6148-9-129) give the male cat walk. For the ox and Bactrian camel, [Catavitello et al. 2018](https://doi.org/10.7554/eLife.38190.009) give the speed in Table 1 and stance share and period in Figure 2 supplement 2, C and D. Each stance duration is the reported share of the period. Only the dog and cat rows carry stride spread.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionLegged.test.ts` requests footfalls and movement from one timing command, compares their stride records, checks tempo sensitivity and requires refusal of an incompatible rig. `AutoMovieMotionAnimalDraft.test.ts` uses the ox clock for a hitched cart. Neither case has been run on the new SDK.
