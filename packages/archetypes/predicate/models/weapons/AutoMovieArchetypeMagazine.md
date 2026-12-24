# src/models/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A pistol's or a rifle's magazine is an inert prop: a hollow box on a base plate, two lips over its open top and a follower between them. A rifle's bends forward to its base. A full one shows its topmost dummy round; the others are only a mass. It has no spring, and nothing in it moves, as its description says.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Outer sizes and the empty mass are the maker's or, for a specimen, the author's. Wall, lips, follower, bend and round are dimensions with a reference by kind, and so is the rounds' mass, which a full magazine adds to its own. The bend's quarter in the upper half is an authored share. A relation keeps the round off the lips.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The carried cases stand the pistol's magazine on its base plate at its length with the feed up, weigh a full one and find its topmost round under the lips. A rifle's has its author's length, depth, bend and masses. Reported are a specimen without a width, a round wider than the box, lips that meet and a round in an empty magazine. The cases are written and have not run.

- satisfied: false
