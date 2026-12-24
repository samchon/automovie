# src/models/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A percussion rifle for the screen has a bored barrel, a side hammer that cocks on a hinge, a trigger that pulls, a nipple that a cap can sit on, and a ramrod that draws out of its channel and its pipe. The hammer's nose is declared from its head to the nipple's top or the cap's crown. Nothing in `firearm-geometry/declarePercussionLock.ts` holds the drawn hammer until the trigger moves. A joint that holds another, missing in the compiler, replaces the tagged place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Overall length, barrel, bore and mass belong to one recorded rifle, or the author gives another's sizes whole. The rest of the build, the lock and the ramrod are authored stock values, and each can be given. The breech lies the barrel's length behind the muzzle, and the ramrod's line lies its pipe's radius under the barrel.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test seats the cap's socket on the nipple's top a centimetre ahead of the breech. Named cases hold the lock to the right of the barrel, the fallen hammer down to the nipple and the sling on the fore-stock's underside. At full cock a centimetre stays free over the nipple, and a hammer turned further is reported. Another rifle of its author's sizes has a clear bore, wears a cap and lets its rod out of the pipe. These tests have not run since the source changed.

- satisfied: false
