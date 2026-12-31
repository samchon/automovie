# src/templates/gym/AutoMovieArchetypeHeavyBag.ts#AutoMovieArchetypeHeavyBag.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareHeavyBagPart.ts#declareHeavyBagPart`. That helper emits `mount`, `swung`, `swayed` and `bag` bodies via `declareStandingBodies` linked by `swing`, `sway` and `twist` hinges over symmetric `[-swingTravel, swingTravel]` and `[-twistTravel, twistTravel]` ranges, with `hook` and `target` sites, the `bag` `roundRod` (with optional `squeeze` yield), `dressOf(TRAINING_DRESSES.heavyBag, ...)` drawings and `totalKg: massKg`. When `chain` is supplied, it adds a `bundle` group whose `atFirst` body mounts a nested `strands` assembly containing a `solidGroups` entry of `strutBetween` chain strands turned symbolically by `turnedFrame("y", MEASURE.over(MEASURE.times(360, { dimension: "{strand}" }), stated))` and weighted by `chain.mass`, leaving the authored `chain.strands` count unchanged for compiler checking with `least: 1`. `@automovie/compiler` and `@automovie/geometry` evaluate the hinge chain, repeated strand group, counts, findings and mass allocation.

- satisfied: true
