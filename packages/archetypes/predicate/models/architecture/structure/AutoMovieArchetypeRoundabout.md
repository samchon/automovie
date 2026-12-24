# src/models/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The fixed half of a playground roundabout is its spindle, with a socket at its top. The turning platform is a model of its own that a motion spins on this one, since both halves carry their own mass. The ground round it belongs to the place and is not declared here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every number is a dimension of the draw, stated by the author. The spindle ends a deck's thickness below the platform's top. Two rows keep the platform off the ground and the spindle inside it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeRoundabout.test.ts` builds this frame at two radii under the platform. The dimension cases report a platform on the ground and a spindle wider than the platform. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.disc

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A round platform carries one declared grab bar, which the compiler repeats evenly round it as often as the author says, with a hand site on each and one surface to stand on. The disc is one rigid body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every number is stated by the author; four bars, an authored count, stand where none is stated. A bar stands the author's inset inside the rim and its grip ends at the bar's top. Relations keep each bar on the platform and the bars apart, both read from the built parts. Rows keep the platform off the ground, a bar on its own side of the spindle and a hold no longer than its bar.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test stands four bars a quarter turn apart, the first toward +Z, and applies the shared model checks. The disc case finds the next bar as far out as the first. The dimension cases space six bars, report bars that meet, stand over the rim or are shorter than their hold, report more bars than fit and measure the gap of two bars set as close as they may stand. The changed cases have not run in CI.

- satisfied: false
