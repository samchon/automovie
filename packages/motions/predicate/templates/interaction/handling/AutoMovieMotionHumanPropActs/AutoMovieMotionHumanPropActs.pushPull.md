# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The load declares the Lett and McGill force level separately from the walking steps. A pull faces the entered heading, a drag walks along the path and a stationary press holds the original stance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanPropActs.pushPull binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanPropActs.pushPull: Motion template. It composes a standing load interaction by declaring either a stationary open-palm press or a walk with the load, using custody push, handle contacts and resistance force, with decisive `press` or travel `release` events. The capture cases `push-pull-push`, `push-pull-pull`, `push-pull-drag` and `push-pull-press` in `packages/motions/src/executable/cases/pushPullCases.ts` stage a sled with two pole handles at the average performer's shoulder half-width and forearm height. In the press row the sled is fixed. Each case plays `pushPull` with a light load: 1.4 m of travel forward, back or dragged behind, or, in the press row, a 1.5 s stationary press. Each samples the hold from `roll` (or `press`) to `release` and requires:

- each hand's grip, or its palm in the press row, within the site tolerance of its handle at every sample;
- the trunk to lean toward the resistance, forward for push, drag and press and back for pull;
- in the travel rows, the body to end the authored 1.4 m on within the slip tolerance, and the sled to keep its fore-aft offset to the body within the slip tolerance;
- in the drag row, each wrist below and behind its shoulder, with the handle behind the hips;
- in the press row, the pressed sled to keep its place and rotation within the refinement tolerances, and the dwell to last the authored 1.5 s;
- the standard standing verdicts.
