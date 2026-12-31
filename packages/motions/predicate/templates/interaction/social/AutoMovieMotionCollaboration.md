# src/templates/interaction/social/AutoMovieMotionCollaboration.ts#AutoMovieMotionCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every item is picked up by `AutoMovieMotionHandling.pickUp`, goes from hand to hand by `AutoMovieMotionExchange.handOver` and is put down by `AutoMovieMotionHandling.putDown`. Until it is lifted, `AutoMovieMotionContact.rest` keeps it on its place.

A step begins when the item has come and its holder is free. The holder is free at the end of the step in which it gave the item before. That step follows from the authored order of holders, so `withdrawals` keeps its name for each position in the line and no time is compared.

The begin of a step is an instant with both as lower bounds, and the compiler finds its second. Each grip lasts until the next holder has the item, by the name of that moment. The act ends after the last step of every item.

In `src/templates/interaction/social/AutoMovieMotionCollaboration.test.ts`, "things go down a line, and each change waits for whoever is still busy" fails if a step starts before its item or its holder is free, "each holder opens at release and the receiving jaw stays closed until the stack bears the load" fails if a grip ends before the next holder has the item, and "A queued item rests on its source until its own turn, also with the bodies in reverse order" fails if a waiting item has no support.

- satisfied: true
