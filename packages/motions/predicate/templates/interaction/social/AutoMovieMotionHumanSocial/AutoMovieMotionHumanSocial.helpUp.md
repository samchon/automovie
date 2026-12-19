# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helper` and `helped`, both performing `support` with declared four-stance sequences, contact sets, preferred get-up poses and events up to standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledHelpUp.ts#humanCoupledHelpUp`, which only selects literal stance durations from `STANCE_SECONDS`, contact records and authored pose references from `GET_UP_POSES` for each role; the Motion compiler solves the hands, bodies and support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.helpUp: Motion template. It returns a mutual record casting `helper` and `helped`, both performing `support` with declared four-stance sequences, contact sets, preferred get-up poses and events up to standing. No public test or feature case plays this record's cast: the promise that the helped person rises from the floor through sitting and squatting by the helper's hand and ends standing is unmeasured. The SDK test that compared the record's returned parameters with the passed ones was removed.
