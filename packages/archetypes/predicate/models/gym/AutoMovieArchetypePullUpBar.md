# src/models/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A round bar runs level between two posts, for a gym or for gymnastics. Each post stands on a floor plate. Two cables hold each post of the horizontal bar to the floor, and a gym's posts too when the author states them. The bar does not bend under a swing.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A post stands one radius outside the bar's end. The norm measures the horizontal bar's upper edge, so its axis is that edge less half a bar, and every measure left out is drawn within the norm's tolerance. An inequality written by hand in `src/internal/training-apparatus/createPullUpBarArchetype.ts` keeps each post as wide as the bar's end; geometry's relation between parts replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests build a gym's bar and a low thick one at an author's own sizes, take the horizontal bar to both ends of the norm's tolerances, count its four cables, and set its height by the axis or by the edge. They refuse a post thinner than its bar. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
