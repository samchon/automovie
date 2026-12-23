# src/models/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Approach, foul line, lane and two flat-bottomed gutters are boxes joined edge to edge, and ten thin discs mark the pin spots. Each spot is anchored one spacing and one turn from the spot before it, so the compiler lays out the triangle.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Lengths are the rule's own numbers of feet and inches times a unit. The slab height, gutter drop and disc size are authored constants, and only the lane's width is drawn, within half an inch of 41.5 in.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The named case measures the lane from the foul line to the pit, the 15 ft approach and the head pin 60 ft out. No promise measures the other nine spots, whose contacts are only compiled.

- satisfied: false
