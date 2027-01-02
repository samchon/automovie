# src/templates/vehicles/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRailCarriage.part` delegates directly to `src/internal/templates/railCarriage/declareRailCarriagePart.ts#declareRailCarriagePart`, composed purely with `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeBandRoll`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling` and `AutoMovieArchetypeMatter`. Implements the SCRTD 75-foot rapid-transit car geometry, floor/roof/couplers/end gangway walls, side sills/lintels/window posts/clear panes across doorway intervals, 3 paired sliding doors per side with `Follower` couplings and grab poles, rowed double seats with aisle seat contact, 2 swiveling bogie trucks with solid steel wheelsets and steel rolling bands, selectable `principal` doorway (`threshold`/`doorway`/`grabRail`), optional `standingFittings` (`overheadRail`, stays, counted swinging `strapPendulum*` loops with `strapGrip*`, and sliding `stopButton` with `stopButtonFace`), `COLORS`/`REFERENCE`/`BUILD`/`BANDS`/`UNITS`, `mirrorSides` door/truck symmetry, and `totalKg`. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

Interval cursor uses comparison, window count uses an integer loop, pane depth uses symbolic `AutoMovieArchetypeMeasure.greatest`/`difference`/`sum`/`product`, and axle count uses comparison; `src/internal/templates/railCarriage/declareRailCarriagePart.ts` has no host `Math` calls.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.partPlatform

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRailCarriage.partPlatform` delegates directly to `src/internal/templates/railCarriage/declareRailCarriagePlatformPart.ts#declareRailCarriagePlatformPart`, which forwards unchanged to `AutoMovieArchetypeRailPlatform.part`. No hidden calculation, no legacy wrappers, and no type assertions.

Interval cursor uses comparison, window count uses an integer loop, pane depth uses symbolic `AutoMovieArchetypeMeasure.greatest`/`difference`/`sum`/`product`, and axle count uses comparison; `src/internal/templates/railCarriage/declareRailCarriagePart.ts` has no host `Math` calls.

- satisfied: true
