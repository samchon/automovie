# src/models/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This passes the author's figures on as the siege engine of kind trebuchet: frame, throwing arm, hung counterweight, sling pouch and winch. The counterweight's hinge and the winch follow the arm by declared ratios.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The arm's reach is the cocked angle plus a half turn, as a law in the draw. No throw is estimated: masses, travel and ratios are stated, and the arm's sections use authored shares of its length.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeTrebuchet.test.ts` raises the pouch from the cocked arm to the release while the counterweight stays plumb. It refuses a counterweight outside its band and an arm turned past its reach.

- satisfied: true
