# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `helper` and `helped`, both performing `support` with declared four-stance sequences, contact sets, preferred get-up poses and events up to standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledHelpUp.ts#humanCoupledHelpUp`, which only selects literal stance durations from `STANCE_SECONDS`, contact records and authored pose references from `GET_UP_POSES` for each role; the Motion compiler solves the hands, bodies and support.
