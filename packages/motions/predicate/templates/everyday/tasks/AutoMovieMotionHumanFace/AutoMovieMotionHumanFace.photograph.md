# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The photograph declaration brings the camera screen to the nose bridge while aiming its lens and gripping the support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.photograph` composes `screen`-to-`noseBridge` reach, `AutoMovieMotionHumanLook.aim` on `lens`, and opposite-hand `Grip.on` on `support` (or holder-selected `sided` wrappers), computing no aim vectors locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires the camera held at entry and a free supporting hand.
