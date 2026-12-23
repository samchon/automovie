# src/models/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A percussion rifle for the screen has a side hammer that cocks on a hinge, a trigger that pulls and a nipple for the cap. The hammer's nose is declared from its head to the nipple's top, so the two meet at rest. The sear, the ramrod and the cap are not modelled, so nothing links the trigger to the hammer. The hammer follows the trigger in `firearm-geometry/declarePercussionLock.ts` once the sear joins them, and the ramrod lies in pipes under the barrel.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Overall length, barrel and mass belong to one recorded rifle. Stock, wrist, trigger and hammer places and both travels are authored numbers beside them, and the breech lies the barrel's length behind the muzzle. No parameter besides the id changes the result. Each of these measures becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test seats the cap on the nipple's top a centimetre ahead of the breech. Named cases hold the lock to the right of the barrel, the fallen hammer down to the nipple and the sling on the fore-stock's underside. At full cock a centimetre stays free over the nipple, and a hammer turned further is refused.

- satisfied: true
