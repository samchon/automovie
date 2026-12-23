# src/models/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Pistols, a revolver and a flintlock are declared as solid boxes and struts with their moving controls: trigger, slide, hammer, cylinder, gate or lock. Loaded rounds are a mass inside the grip, the cylinder or the breech. Chambers and barrel in `firearm-geometry/declareRevolver.ts` and `declarePistol.ts` are not bored, no magazine leaves the grip and no case is thrown; bored tubes and a magazine on its own joint replace the solids.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A maker's figures size each named model and the author gives what the maker does not print. The weight of a loaded gun is one sum, the revolver's cylinder follows the hammer by one chamber, and the parts stand on one another by connections.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests find a full G17 237 g heavier than an empty one, its slide and sights drawn back while the muzzle stays, and the revolver's next chamber in the last one's place at full cock. A named case reads length, trigger reach and the muzzle's direction. These tests have not run since the source changed.

- satisfied: false
