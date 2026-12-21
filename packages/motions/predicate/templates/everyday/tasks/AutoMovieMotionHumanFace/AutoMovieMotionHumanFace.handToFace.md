# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.handToFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The handToFace declaration brings the hand or held prop to the specified anatomical region.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.handToFace` forwards `hand`, `region`, `contact` and optional `prop` directly into `AutoMovieMotionHumanReach.face` on the `ready`–`relax` window without resolving live head frames locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires arrival, task completion, dwell and release in order.
