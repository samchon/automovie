# src/models/props/tool/AutoMovieArchetypeFishingRod.ts#AutoMovieArchetypeFishingRod.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The simple rod is a cork handle and a thinner blank that the declaration bends over its whole length above the handle. The compiler cuts the blank into hinged links, limits them by the least distance of its ends, and carries the tip with the last of them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A listed model brings its own length and weight, and an author's own rod states them. The author measures the handle's thickness. The handle is 120 mm long after a published recommendation, and the blank 6 mm thick by authored choice, where the author states nothing else. The blank is as thick at its tip as at its handle: the compiler bends no tapering bar, and the source marks the place. It carries no reel, rings or line; the spinning rod family has those parts.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Each listed rod stands on its butt at the listed length and weight, is gripped round its handle and casts along itself from the tip. `AutoMovieArchetypeFishingRod.test.ts` bends a listed rod and an author's by every hinge while the handle stands still, and reports a handle as long as the rod and a blank thicker than its handle. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
