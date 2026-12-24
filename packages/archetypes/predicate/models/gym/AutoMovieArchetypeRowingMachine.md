# src/models/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Seat and handle slide along the rail on their own joints, and the two foot plates are fixed. A chain runs from the handle into the housing and is drawn out with it. A fan turns in the housing's round opening when the author gives one. The handle does not drive the fan and the pull has no resistance: `src/internal/training-apparatus/declareRowingMachine.ts` names the engine's one-way clutch and resistance of a joint, which join the two.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rail's top is the seat's height less its thickness. The published machine gives the length, the width and, by its legs, the seat's height and the weight that the author leaves out. The opening's rim lies midway between the fan and the housing's nearest side. The model states that the handle keeps off the housing and the fan that turns in its opening, the seat off the foot plates and the two feet apart. Rows in `src/internal/training-apparatus/createRowingMachineArchetype.ts` still keep the seat on its narrower rail and everything within the machine; geometry has no relation of a wide part on a narrow one.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test moves the seat, then the handle, then both, on either leg height, while the foot plates stay where they were. Unit tests build the published machine and a short one of an author's own, draw the chain out as far as the handle goes, centre the fan in its housing, and report seven layouts that cannot meet, a handle inside a closed housing and one inside an open one among them. The gym case reads the seat's height and the grips' spacing. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
