# src/models/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The wire in `balance-apparatus/declareTightrope.ts` is a straight, stiff bar between two posts, walked along its whole span. A real wire, and a slackline more so, sags and sways under its walker. A cable that yields to a load by its tension and stiffness replaces the bar.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each post stands one radius past the wire's end and reaches the floor by a cast. The two `constraints` in `balance-apparatus/createTightrope.ts` restate by hand that the wire clears the floor and lies below the post tops. A general check of parts against the floor and against each other replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gym cases build a high wire and a low, long one. They touch each post to its end of the wire, stand both on the floor and read the wire at its stated height and span. A mechanism test refuses an overhang that leaves the wire showing above a post.

- satisfied: true
