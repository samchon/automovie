# src/templates/interaction/social/AutoMovieMotionCollaboration.ts#AutoMovieMotionCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every item is picked up by `AutoMovieMotionHandling.pickUp`, goes from hand to hand by `AutoMovieMotionExchange.handOver` and is put down by `AutoMovieMotionHandling.putDown`. Until it is lifted, `AutoMovieMotionContact.rest` keeps it on its place.

A step begins when the item has come and its holder is free. The holder is free at the end of the step in which it gave the item before. That step follows from the authored order of holders, so `withdrawals` keeps its name for each position in the line and no time is compared.

The begin of a step is an instant with both as lower bounds, and the compiler finds its second. Each grip lasts until the next holder has the item, by the name of that moment. The act ends after the last step of every item.

- satisfied: true

