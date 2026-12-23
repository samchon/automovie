# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A crossbow is handed over with a trigger, a stirrup that a foot goes through and a string spanned by a crank or by hand. Pulling the trigger does not free the string. The joint `crank` in `declareCrossbow.ts` carries no part, so its handle is not drawn; a drawn arm and grip that clear the string on every turn repair it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

With the crank, the string's stroke is declared to follow it over the crank's whole travel; for stirrup spanning that link is left out. Trigger travel is always the author's, and the stirrup's opening is an authored size. No parameter reaches it in `stage-prop-geometry/BOW_CROSSBOW.ts`; it becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test refuses moving the string alone while the crank drives it, accepts the crank, then removes the crank and draws the string directly. The named case checks butt and mass, and finds a shod foot's height free before a tread that faces back toward the stock.

- satisfied: true
