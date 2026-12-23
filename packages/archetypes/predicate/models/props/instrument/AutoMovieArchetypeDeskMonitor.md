# src/models/props/instrument/AutoMovieArchetypeDeskMonitor.ts#AutoMovieArchetypeDeskMonitor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One panel, or two on a crossbar, hangs on a tilt head over a column that slides in a sleeve. Each panel has a glass set in its frame and a power button under its edge, and both panels tilt and rise together. No cable or picture belongs to the model.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Panel, stand, travels and mass are required from the author. The glass is the panel less its bezels, and the head, crossbar and column are named shares of the column's width. Three limits keep the bezel and the button smaller than the panel they belong to. Nothing in `createDeskMonitorArchetype.ts` states that the panel keeps clear of the base when it tilts or that the raised column stays in its sleeve, so a panel that swings into its base is accepted. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The monitor cases keep the raised column in its sleeve, the panel on its head, two panels the stated gap apart, and the reference panel, tipped forward, clear of the sleeve and the base. Refusals cover the three limits, a gap given to a single panel and a pair without one.

- satisfied: true
