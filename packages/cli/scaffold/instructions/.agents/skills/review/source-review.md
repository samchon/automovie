# Source review

Use a [separate context](../story/workflow/routes.md#separate-contexts) for source review. If isolation is unavailable, label any self-review and report the independent check as unperformed.

Read the whole change with its callers, inputs, consumers, error paths and tests. Verify that each public option serves a caller and each representation excludes invalid combinations.

Search each custom [action](../motion/custom-actions.md#what-the-source-may-hold) and [model](../3d-modeling/custom-models.md#what-the-source-may-hold), helpers included, for a calculation its source may not hold and each model for motion.

## Documented behavior

Compare each documented behavior with the implementation and the sources it cites. Report any behavior, measurement or limit it claims without support.

## The actual consumer

Test changed and preserved behavior in the actual consumer. Trace displayed poses and joins to their supplying actions and overriding layers. Inspect the relevant surfaces in [diagnostic stills](../visual-debugging/capture.md#times). Use [video review](delivery-review.md#video) for media approval.

Check each scene's beat citations and stated choices against the screenplay and studies. Follow those choices to their implementations. Check the played scene under [segment review](../motion/playback.md#watch-the-passage).

Send omissions, bad comments and incorrect values to the film author, misperformed values to the action owner and writing defects through [film repairs](delivery-review.md#repairs).

Attribute playback and [listening observations](../audio/listening.md#listening-and-acceptance) to the person who watched or listened. Report unavailable hosts, platforms and checks.
