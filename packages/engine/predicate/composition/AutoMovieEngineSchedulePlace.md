# src/composition/AutoMovieEngineSchedulePlace.ts#AutoMovieEngineSchedulePlace.prepareIntent

## @evidence contracts/development/common.md#meaningful-documentation

Prepare placement of one intent on the walk. The returned function takes a film start second, appends the entry and returns its film end second. It rejects a negative duration, an unmatched contact, an invalid cut or a duplicate anchor. The default allocator uses the current entry count. The composition resolver passes a shared allocator for placements that can call back into the walk.

## @evidence contracts/development/implementation.md#principled-implementation

Read timing before reserving the index because timing may place a dependency. Resolve the cut in action seconds, then add the film start to the cut time or full duration to get the end. Add that same start to every event and to the first matching contact, keeping the contact only through the cut, inclusive. Reserve the index before passing the draft to outcome and state so reentrant placement can reserve its own. Append the enriched entry and set `walk.last` before checking and registering its anchor. `readAnchor` filters the retained cues against the realized interval when another placement reads them.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the intent and cut reader. Each placement reads timing once and runs the cut reader against the current walk. The contact lookup short-circuits on the first match. A separate pass translates every supplied event because the entry preserves all their film cues for later readers. An authored anchor adds a search of the registered anchors and a cue-track lookup. Per placement, the walk retains one entry with its cues and at most one anchor draft sharing those cues.
