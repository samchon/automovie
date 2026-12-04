# src/populationRuntime/AutoMovieEnginePopulationFormation.ts#AutoMovieEnginePopulationFormation.prepareSampleFormationSlotMotions

## @evidence contracts/development/common.md#meaningful-documentation

Prepare one fixed cue list for a formation and the slots this consumer will
read. A slot's reader takes shot-local seconds and returns the selected motion
state, borrowing the retained states and their identity. An unnamed or
unselected slot reads the identity state.

## @evidence contracts/development/implementation.md#principled-implementation

Select the same cues as the single-member reader and sort each slot by start
and code-unit cue id. Repeated slot names select one occurrence of each cue in
the list. Each slot keeps its own ordered holds and uses the same clamped
interpolation and deferred easing error as the single-member reader.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation scans the cues and the matching formation's slot references once.
It prepares interpolation once for each cue object used by the selected slots.
Each selected slot with cues keeps its own ordered reader and binary time
search. The geometry query requests representative slots, and the renderer
requests exceptions with concrete instances. No index or reader state changes
when sampled.
