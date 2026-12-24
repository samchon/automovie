# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The clock and the stroke of `Tool.cycles`, with the tool registered as an extension of the hand and carried throughout.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool, the work, the stroke, the count and the lengths are parameters. An omitted site is `face`, and the registration names the site `grip`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `tool-hammer`, `tool-saw`, `tool-stir` and `tool-screwdriver` check a grip through four contacts and the stroke between them: a head that lands on its mark and is raised before each blow, a blade over the whole cut and back, a bowl that goes round at its radius over the bottom, and a tip that stays while the hand turns. The test beside the file checks a saw that stays in its grip and follows both ends of the cut. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
