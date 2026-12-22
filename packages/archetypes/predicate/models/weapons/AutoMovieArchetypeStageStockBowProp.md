# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A crossbow is handed over with trigger, stirrup and a string spanned by a crank or by hand. The crank is a joint without a drawn handle, and pulling the trigger does not free the string.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

With the crank, the string's stroke is declared to follow it over the crank's whole travel; for stirrup spanning that link is left out. Trigger travel is always the author's.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test refuses moving the string alone while the crank drives it, accepts the crank, then removes the crank and draws the string directly. The named case checks butt and mass.
