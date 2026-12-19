# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.pnfHamstring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a partner-assisted contract-relax hamstring stretch through contractRelax, declaring raise, acquire, contract, relax, hold and release phases and a leg pose-key sequence on the layered action clock for return as a prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

contractRelax constructs literal phase lengths from authored seconds, builds pose keys through keyJoints and a local raised helper that writes the authored hip angle, adds smooth cuts through defineHumanCuts and compiles with performLayered; the compiler computes the leg raise, partner contact and motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStretching.pnfHamstring declares: Runs a partner-assisted contract-relax hamstring stretch through contractRelax, declaring raise, acquire, contract, relax, hold and release phases and a leg pose-key sequence on the layered action clock for return as a prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorStretchFeatures.ts ("sit", "floor-stretch-seated-fold", "fold") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
