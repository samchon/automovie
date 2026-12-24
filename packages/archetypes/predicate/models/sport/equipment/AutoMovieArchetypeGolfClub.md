# src/models/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Driver, iron and putter share a straight-sided head with a hosel at its heel, a shaft and a grip. The face leans back by the loft, so a ball struck by it is lifted. The sole turns about the heel by what the lie leaves of a right angle, and the head is mirrored for a left-handed player. Without a stated lie the shaft is square to the sole, which the model's document says.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

How far the face falls back is the head's height times the ratio of two projections over the loft, which the compiler works out. The shaft takes what length the hosel and the grip leave. Loft, lie, hosel and an iron's length are parameters with a reference, and the rules' largest grip and an iron's length are limits on the author's figures. Relations between the parts keep the shaft on the hosel and the grip clear of hosel and head.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`sport-golf-club-iron` soles the head, starts the shaft at the hosel and measures the loft and the heel's side. `sport-golf-club-left-lie` measures a left-handed iron of stated angles, and six rows report what a limit, constraint or relation forbids. The sweep covers the three kinds. None of them has run since the head has a loft.

- satisfied: false
