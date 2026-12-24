# src/models/vehicles/water/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Selecting the canoe kind gives a hull sharp at both ends, with a bow and a stern seat that both face forward. Its sides and their rails rise from the depth amidships to both end posts. Paddles are separate models.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, beam, depths and mass come from one of four makers' sheets, the mass by layup, or are the author's own hull's. Seat height is the author's or drawn between 7 and 9 in over the bottom, and the draft is the makers' reference waterline until the author states a loaded one. Every other size is an authored reference that the author may replace.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The form test finds the same parts as the canoe kind and reports a seat below the bottom. The hull tests stand it at a 4 in draft, admit a deeper one and an own hull, and report a rowboat's hull with the list of its own. A named case measures a side as high as its end posts and the gunwale at the depth amidships. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
