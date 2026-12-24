# src/models/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A wire walker's pole is one rod held at two places about its middle. It is straight, or its ends hang below the hands by a drop the author measured. That shape stays the same however the pole is moved: `src/internal/balance-apparatus/declareBalancePole.ts` names the engine's elastic rod, which replaces the stiff one.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every size comes from the author. Each hand stands half the grip width from the middle. A hanging end falls away by the square of the distance from the hand, in eight straight pieces. The model states that both hands lie wholly on the rod, which the compiler reads from the built rod. A hand is no wider than the grip, so the two do not meet.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gym case reads the length and the two hands their width apart, left on +X. The mechanism tests report a rod too short for its hands and hands that would overlap. Unit tests build a straight pole and a long hanging one, find its ends below the hands by the drop and its weight below them too, and report the same faults at other sizes. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
