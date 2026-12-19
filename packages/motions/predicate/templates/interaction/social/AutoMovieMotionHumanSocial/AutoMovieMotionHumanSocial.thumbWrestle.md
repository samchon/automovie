# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.thumbWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialThumbWrestle.ts#humanSocialThumbWrestle`, which builds only the literal action record, partner mapping and pump count; the Motion compiler computes the clasp and pumps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.thumbWrestle: Motion template. It returns a mutual record casting `one` and `other` through a `handshake` action with five pumps; the record states the paired roles and pump count for the mutual playback. The feature case `social-thumb-wrestle` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` and `b`, 0.6 m apart face to face, through the record, and plays each role's `handshake` with `AutoMovieMotionHumanChain.together` and `AutoMovieMotionHumanExchange.handshake`. It requires `clasp`, `shakeEnd` and `release` in that order, both right `palm` sockets to meet within the shared site tolerance from `clasp` to `release`, and `clasp` to `shakeEnd` to last at least 2 s, which five pumps at 2.43 Hz fill and the handshake's default two do not. It does not read the thumbs.
