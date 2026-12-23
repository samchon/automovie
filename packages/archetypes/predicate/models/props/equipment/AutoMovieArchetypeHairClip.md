# src/models/props/equipment/AutoMovieArchetypeHairClip.ts#AutoMovieArchetypeHairClip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Three kinds are declared: a bobby pin bent from one wire, a rigid headband and a claw clip whose two jaws turn on one hinge. The second jaw follows the first by a declared ratio, which the joint solver applies. The spring that shuts a claw and the give of a pin or a headband are not declared, so a headband does not widen over a head. That the squeezed wings meet and do not cross, and that the teeth pass one another, is judged by rows in `src/internal/hair-clip/createClawClip.ts`, because a declaration cannot yet say that parts stay clear. A `@todo` marks them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Teeth, wings and the pin's crimps are placed by shares of the clip's measures that no parameter reaches. How far a wing may turn is a formula of this one clip.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Closed teeth of the two jaws pass beside each other under the middle, squeezed wings leave that middle free, and the jaw refuses to open past its stop. A jaw angle that would turn the wings through each other is refused for two clips of different proportions. A headband leaves its width free inside, and a pin without room for hair is refused. They are written and not run.

- satisfied: false
