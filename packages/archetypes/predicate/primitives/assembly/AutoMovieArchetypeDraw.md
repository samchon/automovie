# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.draw

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`draw` delegates once to `src/internal/primitives/draw/declareDraw.ts#declareDraw`, returning a shallow copy of the authored `IAutoMovieModelDraw`. Family, units, seed, unseeded policy, fixed values, distinct labels, clauses, wearer names, bands, limits, choices, laws and constraints pass unchanged with no evaluation or repair. `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` resolves the draw, `selectModelClauses.ts#selectModelClauses` selects enabled clauses, `chooseModelOptions.ts` chooses options, `constrainDraw.ts` checks rows and `modelArithmetic.ts` evaluates expressions in binary64.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.band

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`band` delegates once to `src/internal/primitives/draw/declareDrawBand.ts#declareDrawBand`, emitting `{ minimum, maximum, unit, source }` and adding `whole: true` only when requested. Numeric and constant-expression endpoints, reversed bounds and symbolic endpoint shapes pass unchanged with no ordering, conversion, rounding or drawing. `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` validates and resolves bands through `packages/geometry/src/internal/model-draw/modelBand.ts`, and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` scopes the resolved result.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.value

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`value` delegates once to `src/internal/primitives/draw/declareDrawValue.ts#declareDrawValue`, returning `{ value, unit, source }` with optional `whole: true`. The published size and unit pass unchanged with no defaulting, rounding or band inference. `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` applies published values when the author states no figure, and `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts` preserves resolved dimensions and provenance.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.across

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`across` delegates once to `src/internal/primitives/draw/declareDrawAcross.ts#declareDrawAcross`, returning the read rows, dimension, metre unit, source and any stated `least` and `most` bounds. It does not scan rows, select extrema or discard incomplete records; the rows pass unchanged. `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` derives the observed band and reports invalid figures, and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` carries its provenance.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.choice

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`choice` delegates once to `src/internal/primitives/draw/declareDrawChoice.ts#declareDrawChoice`, shallow-copying the authored `IAutoMovieModelChoice`. The preferred option and option map pass unchanged with no filtering, selection, ordering or repair. `packages/geometry/src/internal/model-draw/chooseModelOptions.ts` filters and selects options, and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` reports invalid choices.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.clause

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`clause` delegates once to `src/internal/primitives/draw/declareDrawClause.ts#declareDrawClause`, returning a shallow copy of the authored clause. Its unitless enabled expression, fixed inputs, limits and constraints pass unchanged without evaluating the condition or merging its values. `packages/geometry/src/internal/model-draw/selectModelClauses.ts#selectModelClauses` evaluates and merges active clauses, reporting invalid conditions and conflicts at their authored paths.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.constraint

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`constraint` delegates once to `src/internal/primitives/draw/declareDrawConstraint.ts#declareDrawConstraint`, returning a shallow copy of the authored linear row. Required counts, terms, constant bounds, openness and reason pass unchanged with no elimination, substitution, solve or tolerance applied locally. `packages/geometry/src/internal/model-draw/constrainDraw.ts` checks rows against resolved dimensions and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` reports their located findings.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.unknown

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`unknown` delegates once to `src/internal/primitives/draw/declareDrawUnknown.ts#declareDrawUnknown`, returning a shallow copy of the authored `IAutoMovieModelUnknown`. Identifier, minimum, maximum and optional start pass unchanged without repairing reversed ranges or deriving a starting value. `packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds and solves unknowns through `packages/geometry/src/internal/part-laws/isolatePartMeasures.ts`, exposed via `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.bind`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.equation

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`equation` delegates once to `src/internal/primitives/draw/declareDrawEquation.ts#declareDrawEquation`, returning the authored interface equation unchanged. Meet, distance, on-plane, angle and parallel equations retain their anchors, distances, heights, angles and ranges without normalization or residual evaluation. `packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds and evaluates equations before dependent shapes, using `packages/geometry/src/internal/part-laws/isolatePartMeasures.ts` to isolate roots and report unsolvable systems.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.relation

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`relation` delegates once to `src/internal/primitives/draw/declareDrawRelation.ts#declareDrawRelation`, returning the authored interface relation unchanged. Apart, clear, inside, on and above things, distances, margins, directions, offsets and poses pass as declared with no sampling, clearance or intersection computation. `packages/geometry/src/internal/part-laws/checkPartRelations.ts` evaluates posed relations and emits findings through `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.relations`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.fit

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fit` delegates once to `src/internal/primitives/draw/declareDrawFit.ts#declareDrawFit`, returning the authored model overlap fit unchanged. Part names, optional depth and optional contact direction pass unchanged with no overlap, projection or allowance calculation and without converting a model fit into a radial port fit pair. `packages/geometry/src/internal/part-laws/checkPartFits.ts` measures overlaps at rest and joint samples through `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.fits`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitPositive

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitPositive` delegates once to `src/internal/primitives/draw/declareDrawLimitPositive.ts#declareDrawLimitPositive`, emitting a required limit with minimum 0, open minimum, unbounded maximum, the stated unit and source. It does not inspect, clamp or reject the authored measurement. `packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` check authored values against limits and report located findings.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitCount

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitCount` delegates once to `src/internal/primitives/draw/declareDrawLimitCount.ts#declareDrawLimitCount`, emitting a required whole unitless count with `least`, optional `most` and the stated reason. It neither rounds nor raises invalid counts. `packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` check whole-count limits and report invalid values at their path.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitAngle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitAngle` delegates once to `src/internal/primitives/draw/declareDrawLimitAngle.ts#declareDrawLimitAngle`, emitting a required closed degree range with the stated minimum, maximum and reason. It performs no wrapping, normalization or comparison. `packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` compare authored angles against the stated stops.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitRange

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitRange` delegates once to `src/internal/primitives/draw/declareDrawLimitRange.ts#declareDrawLimitRange`, emitting the stated unit, minimum, maximum and reason with optional openness, whole-count and required rules spread unchanged. Named bounds, constant expressions, reversed bounds and invalid options remain authored for the compiler. `packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` validate bounds and authored measurements and report findings.

- satisfied: true
