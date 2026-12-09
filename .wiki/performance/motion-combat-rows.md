# Combat rows: cost

The stage-fight rows of round 1 (`AutoMovieMotionHumanStageFight`, the `AutoMovieMotionHumanGrappling` holds, the `AutoMovieMotionHumanReaction` reactions and evasions) add no sample-time work: each returns its base command's prepared motion unchanged.

Preparation adds at most one `AutoMovieMotionHumanVariation.strike` draw and one region-radius read per open-hand strike, and only under a manner variation. Every other row only spreads fixed parameters into its base command's context.

So a row costs what its base command costs (`Touch.touch`, `Grappling.clinch`, the internal `give`, `flinch`, `Strike.step`). Profile those at their owners; no row-specific measurement is needed.
