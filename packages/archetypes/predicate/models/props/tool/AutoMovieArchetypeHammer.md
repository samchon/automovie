# src/models/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The hammer has a shaft and a head with a claw, a ball or a plain end. High detail eases the head corners and tapers the handle above the grip. Omit `detail` or choose `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The handle turns a meridian around the shaft. Its radius stays constant from the butt to the end of the grip. The head keeps its striking plane and the selected peen retains its mounting frame.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeHammer.test.ts` checks all three peens on two sizes, with a full-length grip as well. It measures the striking face and the shaft diameter over the grip. The existing contract cases include `src/executable/cases/swungCases.ts` and `src/executable/cases/workshopCases.ts` and `src/models/props/tool/AutoMovieArchetypeHammer.test.ts`.

- satisfied: true
