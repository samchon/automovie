# src/templates/focus/AutoMovieEnvironmentStations.ts#AutoMovieEnvironmentStations.around

## @evidence .agents/skills/contracts/clauses.md#api-composition

`around` calls `src/internal/templates/declareFocusSpace.ts`, which uses only the public `AutoMovieEnvironmentFocus.compose` and `AutoMovieEnvironmentSpace.compose`. It appends the furnished content as one entry to the caller's `host` layout, or to a layout named `id`, and names one station per literal key whose `anchor` and `focus` are paths, with the caller's `sites` copied as local offsets. No station position is computed here. `src/templates/focus/AutoMovieEnvironmentStations.test.ts#binds stations inside a supplied building` covers a supplied host, `src/templates/focus/AutoMovieEnvironmentStations.test.ts#binds stations inside a supplied building across turns and focus replacements` and `src/templates/focus/AutoMovieEnvironmentStations.test.ts#binds stations to the focus in each repeated cell` cover turns, replacement and repetition, `src/templates/focus/AutoMovieEnvironmentStations.test.ts#replaces one supplied item inside a keyed relation around a focus` covers keyed replacement, and `src/templates/focus/AutoMovieEnvironmentStations.test.ts#reports a missing layout anchor and retains the other station` passes a fault through.

Observed result: the five cited cases passed in CI run 52530462064, job 162522273720, at commit 720fe02abb2, within an Environments suite of 340 passing tests. Uncommitted work in the checkout has no run behind it.

- satisfied: true
