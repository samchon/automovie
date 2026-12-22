# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Wardrobe, chest, filing cabinet, locker and bookcase are saved under one recipe and built by three producers. All of them share one family name and one set of units.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A switch forwards the recipe and the seed. No size is read on the way.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Its test matches each kind with the kind's own family from the same seed, and refuses a banded size at twice its maximum.
