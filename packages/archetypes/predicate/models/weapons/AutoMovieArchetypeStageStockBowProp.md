# src/models/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A crossbow is handed over with a trigger, a stirrup that a foot goes through and a string spanned by a cranequin with a drawn arm and grip, or by hand. Pulling the trigger does not free the string: no joint can hold another yet, and one that can repairs the trigger in `declareCrossbow.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

With the crank, the string's stroke is declared to follow it over the crank's whole travel; for stirrup spanning that link is left out. Trigger travel is always the author's, and the stirrup's opening, the spanning gear and every place along the stock are inputs with authored defaults.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test reports moving the string alone while the crank drives it, accepts the crank, then removes the crank and draws the string directly. The named case checks butt and mass, and finds a shod foot's height free before a tread that faces back toward the stock. A second case turns the cranequin of an author's own crossbow and finds its arm above the string; it has not run.

- satisfied: false
