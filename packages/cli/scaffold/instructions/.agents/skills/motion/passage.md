# Stage a passage

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

Name the change the audience must see and the cue that makes it happen. In the registered shot, play one actor from the preceding pose through the consequence, with the support and [props](../3d-modeling/archetypes.md) the actor touches. Add the partner before judging a shared contact.

## Choose an action

<!-- @reference Installed act declarations. AutoMovieMotionHandling.pickUp and putDown, AutoMovieMotionContact.handOver. -->

Search the [installed declarations](../development/sdk.md) of `@automovie/motions` by activity, then by verb. Compare the grip and support the act starts and ends with against the adjacent beats. Choose a handle by its position on the prop, independently of what grips it.

Keep an object carried through every handover. Begin the new holder's grip before the previous one ends, or let a support carry the object between them. Give two holders at once separate places on it. Between two people, use one of these.

- Across a counter, begin the receiver's `AutoMovieMotionHandling.pickUp` at or after `leaves` of the giver's `putDown`. Its `support` is the place where the giver put the prop, and `stays` of the `putDown` ends at `lifts` of the `pickUp`.
- For a direct pass, use one `AutoMovieMotionContact.handOver` with both grips. Both hold the prop from `contact` to `parts`.

If no installed action fits, [write an action](custom-actions.md).

## Compose the passage

<!-- @reference Installed staging and act declarations. -->

Start from the nearest [worked beat](examples.md). Put every performer and prop among the bodies of one staging, and begin each act at a moment of the one it follows. Give the staging and the declarations of its bodies to the installed [compiler](../development/sdk.md#compiler).

Put a gesture beside the act it accompanies, on joints and ends that act leaves free. Begin a reaction at the moment that opens the change its performer perceives, such as an object leaving its support.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

## Physical response

<!-- @reference Installed motion simulation window contract. -->

Use the authored path for a known result. Request simulation when the result depends on a physical response, such as a fall, and play the returned performance through both boundaries.
