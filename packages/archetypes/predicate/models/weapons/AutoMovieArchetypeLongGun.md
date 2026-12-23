# src/models/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Carbine, shotgun, musket, bolt rifle and lever action lie from the butt at the origin to the muzzle along positive Z, each with its kind's own action joints. In `firearm-geometry/declareLongGun.ts` stock and receiver are plain boxes and the barrel is solid, so no round is chambered or thrown. A lofted stock and a bored barrel replace them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A named model is taken whole, a kind's published range is held, and the sizes of any other gun are the author's own. The measures of the build are authored and each can be given. The bar behind a carbine's receiver reaches into the stock by the stock's travel and a lap, a sum the compiler evaluates. The densities of stock and fore-end in `firearm-geometry/declareLongGun.ts` are invented and no parameter reaches them; named materials replace them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests hold the Kar 98k to its printed length and barrel, build a gun of no catalogue from its author's sizes, start every kind's barrel where its receiver ends, draw the ramrod clear of the musket's front pipe and carry butt or fore-end on its slide. A named carbine case checks butt, muzzle and length. These tests have not run since the source changed.

- satisfied: false
