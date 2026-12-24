# src/models/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A steel drum or a keg is a thin closed wall with two heads, held at both sides of its top rim and flat enough on top to stack. What it holds is weighed inside it. In `furniture-geometry/createBarrelArchetype.ts` those contents are one still block; a liquid that the compiler moves in a tilted vessel replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The drum's height and weight come together from one of the maker's two drawings, or all sizes from the author. The wall's thickness is an input over a stock value, and the compiler finds the shell's inertia and keeps the contents inside by a declared relation.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests measure the 50 litre keg inside its tolerances over many seeds and match each drum's height with that drawing's weight. A lifting case finds the holds at the left and right of the top rim. A half full pail at an author's sizes, an overfilled keg and the inertia of an empty and a full drum have not run in CI.

- satisfied: false
