# src/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp

## @evidence contracts/development/common.md#meaningful-documentation

The scene names a held prop and its staged choreography beat.

## @evidence contracts/development/implementation.md#principled-implementation

The existing choreography status keeps the prop's grip through the authored movement and publishes the displayed beat.

## @evidence contracts/development/implementation.md#efficient-algorithms

The prop path and holding-arm fits are prepared by the same stage owner before playback.

# src/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence contracts/development/common.md#meaningful-documentation

The prop must enter in the named hand. The authored pose is in the performer's root frame. Positive phase lengths place the accent and restore events, and custody keeps the same grip through the return.

## @evidence contracts/development/implementation.md#principled-implementation

The custody command receives the held pose at both ends and the authored pose at both boundaries of the display hold. The entered base leaves the carrier's channels intact, and an empty recourse ladder leaves an unreachable key to the custody command's refusal.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template reads the entry transform once, supplies four frame-relative keys and prepares one custody part. The same prepared arm and prop tracks provide every playback read without a second plan or hidden state.
