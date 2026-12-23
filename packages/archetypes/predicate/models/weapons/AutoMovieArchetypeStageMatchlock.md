# src/models/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A matchlock for the screen has a pan, a serpentine that turns on its hinge with the match in its jaw, and a trigger that pulls. The match runs from the serpentine's top to the pan by declaration. The sear between trigger and serpentine and the cord behind the jaw are not modelled. The serpentine follows the trigger in `firearm-geometry/declareMatchlock.ts` once the sear joins them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A single museum record fixes the overall length, the barrel and the stock's depth and width. Mass, barrel radius, pull, the lock's places and both travels are authored, and the breech lies the barrel's length behind the muzzle. No parameter reaches them; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test holds the match's burning end over the pan's footprint and above its socket. Named cases hold the lock to the right of the barrel and the sling on the fore-stock's underside, lift the match a centimetre off the pan when the serpentine is drawn, and refuse a turn past its stop.

- satisfied: true
