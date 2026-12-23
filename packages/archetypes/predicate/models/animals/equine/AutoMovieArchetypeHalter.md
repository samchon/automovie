# src/models/animals/equine/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two square loops and two cheek straps are laid against a head of the stated length and radius, with a seat at the poll and a grip on the crown.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Strap lengths are sums of the head's diameter and the strap's authored thickness, and the noseband sits at an authored share of the head's length. The halter's mass is an authored constant.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The case file `halterCases.ts` asks that the straps clear the head in width and depth by at most 3 cm, that the halter ends before the nose, and that its seat is at the poll with the grip outside the head. A head without size is refused.

- satisfied: false
