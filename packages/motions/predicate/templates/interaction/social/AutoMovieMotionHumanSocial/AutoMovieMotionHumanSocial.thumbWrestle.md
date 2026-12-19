# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.thumbWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialThumbWrestle.ts#humanSocialThumbWrestle`, which builds only the literal action record, partner mapping and pump count; the Motion compiler computes the clasp and pumps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.thumbWrestle: Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback. The public SDK test `packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.test.ts` ("social thumbWrestle casts both roles of five handshake pumps") exercises `AutoMovieMotionHumanSocial.thumbWrestle` directly and asserts that social thumbWrestle casts both roles of five handshake pumps.
