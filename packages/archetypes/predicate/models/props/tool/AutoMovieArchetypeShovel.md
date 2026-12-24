# src/models/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A dished steel sheet with a tread along its top, an ash shaft, an open yoke and a cross bar make one shovel. The compiler gives the sheet its wall, keeps the yoke open for the fingers and shares the weight by volume and density.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author measures length, blade width, shaft, bar and mass. The blade is 290 mm high, 2 mm thick and dished 25 mm, the tread stands out 15 mm and the D grip takes 100 mm where the author states nothing else; these are authored sizes. The blade's sides follow a parabola, straight from top to edge. It carries no soil of its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The blade stands on the ground, the yoke spans from the shaft's end to the underside of the bar, and one hand closes over the bar while two can hold the shaft. A negative shaft is reported. `AutoMovieArchetypeShovel.test.ts` drops a line down the blade within its sheet, before it and behind it, measures the tread and the open yoke at two sets of sizes, and reports a shovel without a shaft and a bar within the yoke's foot. The lines are corrected after a run that counted the sheet's inner seams, and not run since.

- satisfied: false
