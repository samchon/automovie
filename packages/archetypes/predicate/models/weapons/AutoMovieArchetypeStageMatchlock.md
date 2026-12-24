# src/models/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A matchlock for the screen has a bored barrel, a pan, a serpentine that turns on its hinge with the match and its cord, and a trigger that pulls. The match runs from the serpentine's top to the pan by declaration. Nothing in `firearm-geometry/declareMatchlock.ts` holds the drawn serpentine until the trigger moves, and the cord keeps its bend. A joint that holds another and a cord that yields, both missing in the compiler, replace the two tagged places.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

One museum record fixes the overall length, the barrel and the stock's depth and width, or the author gives another gun's sizes whole. The mass, the build and the lock are authored stock values, and each can be given. The breech lies the barrel's length behind the muzzle, and the stock, the fore-stock and the lock stand on the barrel's line by connections.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test holds the match's burning end over the pan's footprint and above its socket. Named cases hold the lock to the right of the barrel and the sling on the fore-stock's underside, lift the match a centimetre off the pan when the serpentine is drawn, report a turn past its stop, and build a longer gun of its author's sizes with a clear bore and its cord beside the wrist. These tests have not run since the source changed.

- satisfied: false
