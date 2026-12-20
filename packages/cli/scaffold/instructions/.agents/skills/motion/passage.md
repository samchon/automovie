# Stage a passage

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

Name the change the audience must see and the cue that makes it happen. In the registered shot, play one actor from the preceding pose through the consequence. Include the support and [props](../3d-modeling/archetypes.md) the actor touches. Add the partner before judging a shared contact.

## Choose an action

<!-- @reference AutoMovieMotionHumanHandling.pickUp, putDownPlaying and AutoMovieMotionHumanExchange.handOver and receive. -->

Search the [installed declarations](../development/sdk.md) of `@automovie/motions` by activity, then by verb. Compare the required starting grip, support and exit with the adjacent beats. Follow the action's parameters into `@automovie/interface` for the target frame and available choices.

- Across a counter, sequence the giver's `AutoMovieMotionHumanHandling.putDownPlaying` and the receiver's `pickUp`. Check that the prop rests unheld from `placed` to `gripClosed`. The giver's fingers finish opening at `release`.
- For a direct pass, put `AutoMovieMotionHumanExchange.receive` first and `handOver` second in `AutoMovieMotionHumanChain.together`. Give both parts the receiver's free handle on the same prop. The giver already holds a distinct grip. Check that both hands hold it between `gripClosed` and `release`.

When no installed action or combination expresses the beat, [write an action](custom-actions.md).

## Compose the passage

<!-- @reference Installed motion composition and performance declarations. -->

Declare each performer's chain in play order. Give an action an anchor when another action or a reader refers to it. Supply the composition, film seed and every performer and prop to the installed compiler.

Choose a handle by its position on the prop, independently of the hand.

Use `over` for a gesture the underlying action leaves free. Apply cuts with `until` before `sync`. To time a reaction to a carton leaving the counter, sync it to the pickup's `liftOff` event. Closure comes earlier.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

## Physical response

<!-- @reference Installed motion simulation window contract. -->

Use the authored path for a known result. If a fall needs a physical response, request simulation through the compiler for the affected performers and interval. Check the result and play the returned performance through both boundaries.
