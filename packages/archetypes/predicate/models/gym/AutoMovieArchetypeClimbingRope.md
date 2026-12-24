# src/models/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The rope hangs straight from an overhead anchor and is held anywhere along its line. One that ends above the floor swings two ways about its anchor. The rest of a longer one lies on the floor. The rope does not bend under a climber: `src/internal/suspended-apparatus/declareClimbingRope.ts` names the engine's loose cord, which replaces its stiff pieces.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives the anchor's height, the whole length, the thickness and the weight. The free end is the anchor's height less the length, and what is left over becomes the tail. The compiler works out the swing.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests hang two ropes of different makes, swing both to and fro and sideways about their anchors, and lay a longer rope's tail on the floor without losing any of its length. A mechanism test lets a rope just touch the floor, lengthens it, and reports one without a length. The gym case finds the top at the anchor and the end one length below. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
