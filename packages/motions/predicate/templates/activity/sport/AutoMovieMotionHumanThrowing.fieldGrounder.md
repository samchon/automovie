# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.fieldGrounder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanThrowing.fieldGrounder` composes a `stand` base with `AutoMovieMotionHumanTrunk.crouch` (`knee` flexion with flat heels and trunk `pitch`) and either `AutoMovieMotionHumanIntercept.take` or `AutoMovieMotionHumanIntercept.takeGloved` (`worn` glove `pocket` site) across the fixed `set`, `ready` (still hold) and `relax` phases, decisive at `ready`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template forwards authored phase durations (`set`, `hold`, `relax`), crouch angles (`knee`, `pitch`) and `grounder` reception parameters directly into primitive operands without computing grounder bounce trajectories, glove intercepts or lower-body inverse kinematics locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The tests `"one hand receives a launched apple and a worn pocket receives a grounder"` and `"fieldGrounder prepares bare-hand and gloved crouch receptions through the public SDK and refuses invalid requests"` in `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.test.ts` cover both `glove !== undefined` (`takeGloved` worn glove `pocket`) and `glove === undefined` (`take` bare-hand `grip`). Through `AutoMovieCompiler.motion.prepare` with a real throwing partner and baseball, the test verifies `ready` precedes `relax`, the fielder's hips drop into the crouch at `ready`, and both a missing worn glove and a negative `set` duration are refused with compiler findings.
