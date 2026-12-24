# src/models/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Carbine, shotgun, musket, bolt rifle and lever action lie from the butt at the origin to the muzzle along positive Z, each with its kind's own action joints. Barrels are bored, a musket's to its breech plug. A breech block runs back in a hollow receiver and opens the ejection port, or a bolt opens the magazine under it. The stock tapers to its neck and the ramrod runs in open pipes. Loading and throwing a case belong to a motion. Nothing holds a drawn musket cock in `firearm-geometry/declareFlintlock.ts` or a lever action's hammer in `firearm-geometry/declareLeverAction.ts` until the trigger moves. A joint that holds another, missing in the compiler, replaces the two tagged places.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A named model is taken whole, a kind's published range is held, and the sizes of any other gun are the author's own. The build and the mechanisms are authored stock values, densities and calibres among them, and each can be given. The bar behind a carbine's receiver reaches into the stock by the stock's travel and a lap, a sum the compiler evaluates.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests hold the Kar 98k to its printed length and barrel, build a gun of no catalogue from its author's sizes, start every kind's barrel where its receiver ends, draw the ramrod clear of the musket's front pipe and carry butt or fore-end on its slide. Named cases check a carbine's butt, muzzle and length, look down the musket's bore, pump a shotgun of its author's sizes until its port is clear, and open a rifle's bolt over its magazine. These tests have not run since the source changed.

- satisfied: false
