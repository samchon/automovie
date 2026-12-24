# src/models/props/instrument/AutoMovieArchetypeDeskMonitor.ts#AutoMovieArchetypeDeskMonitor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One panel, or two on a crossbar, hangs on a tilt head over a column that slides in a sleeve. Each panel has a glass set in its frame and a power button under its edge, and both panels tilt and rise together. An inlet at each panel's back takes a cord, which is a thing of its own, and the picture belongs to the renderer.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Panel, stand, travels and mass are required from the author. The glass is the panel less its bezels, and bore, column, head, crossbar, button and inlet are inputs of the build with authored defaults. A relation keeps both panels clear of the stand, upright, raised and tipped either way. Six constraints in `createDeskMonitorArchetype.ts` keep a screen inside the bezels, the column in its sleeve, the head above it and the button on the panel's edge by sums that are particular to this model. They leave when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The monitor cases keep the raised column in its sleeve, the panel on its head, two panels the stated gap apart, and the reference panel, tipped forward, clear of the sleeve and the base. Refusals cover the constraints, a gap given to a single panel and a pair without one. A larger monitor of another build and a panel that would tip into its base have not run yet.

- satisfied: false
