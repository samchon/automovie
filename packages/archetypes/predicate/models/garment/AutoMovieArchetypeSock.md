# src/models/garment/AutoMovieArchetypeSock.ts#AutoMovieArchetypeSock.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The foot profile may stop at the toe opening or at the ankle. Ordered leg sections, a separate cuff and reinforcement panels share the same cut and seam declarations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cuts use the stated level heights, half girths and guard insets. The compiler resolves the curves, fits the panels and attaches overlays.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSock.test.ts` covers the turned heel, trim, fabric and invalid dimensions. `AutoMovieArchetypeSockProfile.test.ts` checks the extra rims, ordered levels, separate cuff area and reinforcement stitches.

A direct caller is `src/models/garment/AutoMovieArchetypeSock.test.ts`.

The cuff and heel cases for `declareSock` passed on `018df2b6652` with working changes. The profile tests also retained all three terminations and both guard overlays and rejected reversed levels. Archetypes must run the full suite with the shared strip revision.

- satisfied: false
