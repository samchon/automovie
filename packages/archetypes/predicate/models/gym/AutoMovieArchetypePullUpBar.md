# src/models/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A round bar runs level between two posts, for a gym or for gymnastics. Each post stands on a floor plate. Two cables hold each post of the horizontal bar to the floor, and a gym's posts too when the author states them. The bar does not bend under a swing.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The bar's length is the room between the posts. A post stands one radius outside it, and the bar runs on to the post's axis. The norm measures the horizontal bar's upper edge, so its axis is that edge less half a bar, and every measure left out is drawn within the norm's tolerance. The model states that each end of the bar lies wholly in its post.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests build a gym's bar and a low thick one at an author's own sizes, take the horizontal bar to both ends of the norm's tolerances, count its four cables, and set its height by the axis or by the edge. They report a post thinner than its bar. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
