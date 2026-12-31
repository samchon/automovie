# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.draw

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`draw` delegates once to `src/internal/primitives/draw/declareDraw.ts#declareDraw`, which returns a shallow copy of the authored `IAutoMovieModelDraw`. Family, units, seed, unseeded policy, fixed values, distinct labels, clauses, wearer names, bands, limits, choices, laws and constraints pass unchanged; no value, choice, bound or limit is evaluated or repaired here.

`packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` resolves the draw, `selectModelClauses.ts#selectModelClauses` selects enabled clauses, `chooseModelOptions.ts` chooses options, `constrainDraw.ts` checks rows and `modelArithmetic.ts` evaluates expressions in binary64. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the authored declaration is preserved, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` compiles a draw-bound part. These cases and independent review remain open here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.band

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`band` delegates once to `src/internal/primitives/draw/declareDrawBand.ts#declareDrawBand`, which emits `{ minimum, maximum, unit, source }` and adds `whole: true` only when requested. Numeric and constant-expression endpoints, reversed bounds and symbolic endpoint shapes pass unchanged; no endpoint is ordered, converted, rounded or drawn.

`packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` validates and resolves bands, and `packages/geometry/src/internal/model-draw/modelBand.ts` supplies its band evaluation; `packages/compiler/src/internal/session/part-model/bindPartTree.ts` scopes the resolved result. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks ordinary, symbolic, whole and reversed bands, and `src/primitives/assembly/draw.test.ts#draw bands, values and observations resolve through compiled part dimensions` checks a compiled band and its reversed-bound finding. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.value

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`value` delegates once to `src/internal/primitives/draw/declareDrawValue.ts#declareDrawValue`, returning `{ value, unit, source }` with optional `whole: true`. The published size and unit pass unchanged; no defaulting, rounding or band inference occurs here.

`packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` applies published values where the author states no figure, and `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts` preserves resolved dimensions and provenance. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the plain and whole forms, and `src/primitives/assembly/draw.test.ts#draw bands, values and observations resolve through compiled part dimensions` checks a published size compiles to the authored 0.25 metres. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.across

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`across` delegates once to `src/internal/primitives/draw/declareDrawAcross.ts#declareDrawAcross`, returning the read rows, dimension, metre unit, source and any stated least and most bounds. It does not scan rows, pick extrema or discard incomplete records; the rows pass unchanged for the compiler to verify.

`packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` derives the observed band and reports invalid figures, and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` carries its provenance. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the row payload and bounds, and `src/primitives/assembly/draw.test.ts#draw bands, values and observations resolve through compiled part dimensions` compiles an observed middle value of 0.3 metres. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.choice

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`choice` delegates once to `src/internal/primitives/draw/declareDrawChoice.ts#declareDrawChoice`, which shallow-copies the authored `IAutoMovieModelChoice`. The preferred option and option map pass unchanged; no option is filtered, selected, ordered or repaired.

`packages/geometry/src/internal/model-draw/chooseModelOptions.ts` filters and selects options, and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` reports invalid choices. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the choice declaration, and `src/primitives/assembly/draw.test.ts#draw choices, clauses and constraints select and check compiled dimensions` compiles the wide option to 0.4 metres. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.clause

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`clause` delegates once to `src/internal/primitives/draw/declareDrawClause.ts#declareDrawClause`, returning a shallow copy of the authored clause. Its unitless enabled expression, fixed inputs, limits and constraints pass unchanged; the builder does not evaluate the condition or merge its values.

`packages/geometry/src/internal/model-draw/selectModelClauses.ts#selectModelClauses` evaluates and merges active clauses, reporting invalid conditions and conflicts at their authored paths. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the clause payload, and `src/primitives/assembly/draw.test.ts#draw choices, clauses and constraints select and check compiled dimensions` compiles an inactive clause and an active fixed clause to 0.3 metres. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.constraint

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`constraint` delegates once to `src/internal/primitives/draw/declareDrawConstraint.ts#declareDrawConstraint`, returning a shallow copy of the authored linear row. Required counts, terms, constant bounds, openness and reason pass unchanged; no elimination, substitution, solve or tolerance is applied locally.

`packages/geometry/src/internal/model-draw/constrainDraw.ts` checks rows against resolved dimensions and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` reports their located findings. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the declaration, and `src/primitives/assembly/draw.test.ts#draw choices, clauses and constraints select and check compiled dimensions` checks an accepted row and a refused row reported at `constraints.0`. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.unknown

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`unknown` delegates once to `src/internal/primitives/draw/declareDrawUnknown.ts#declareDrawUnknown`, returning a shallow copy of the authored `IAutoMovieModelUnknown`. Identifier, minimum, maximum and optional start pass unchanged; reversed or narrow ranges are not repaired and no starting value is derived.

`packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds and solves unknowns through `isolatePartMeasures.ts`, and `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.bind` exposes that operation. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks a valid and a reversed unknown declaration. A solved integral equation case is not in this suite and remains unverified here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.equation

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`equation` delegates once to `src/internal/primitives/draw/declareDrawEquation.ts#declareDrawEquation`, returning the authored interface equation unchanged. Meet, distance, on-plane, angle and parallel equations keep their anchors, distances, heights, angles and ranges without normalization or residual evaluation.

`packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds and evaluates equations before dependent shapes, with `isolatePartMeasures.ts` isolating roots and reporting unsolvable systems. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the distance equation payload unchanged. An executed equation solve is not in this suite and remains unverified here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.relation

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`relation` delegates once to `src/internal/primitives/draw/declareDrawRelation.ts#declareDrawRelation`, returning the authored interface relation unchanged. Apart, clear, inside, on and above things, distances, margins, directions, offsets and poses pass as declared; no sample, clearance or intersection is computed here.

`packages/geometry/src/internal/part-laws/checkPartRelations.ts` evaluates posed relations on request and emits findings, reached through `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.relations` and the compiler relations product. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks an apart relation with a joint pose payload unchanged. A posed relation evaluation case is not in this suite and remains unverified here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.fit

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fit` delegates once to `src/internal/primitives/draw/declareDrawFit.ts#declareDrawFit`, returning the authored model overlap fit unchanged. Part names, optional depth and optional contact direction pass unchanged; the builder computes no overlap, projection or allowance and does not turn a model fit into a radial port fit pair.

`packages/geometry/src/internal/part-laws/checkPartFits.ts` measures overlaps at rest and joint samples, reached through `packages/geometry/src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.fits` and the compiler fits product. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks a contact-directed fit payload. A fit evaluation case is not in this suite and remains unverified here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitPositive

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitPositive` delegates once to `src/internal/primitives/draw/declareDrawLimitPositive.ts#declareDrawLimitPositive`, emitting a required limit with minimum 0, open minimum, unbounded maximum, the stated unit and source. It does not inspect, clamp or reject the authored measurement.

`packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` check authored values against limits and report the located finding. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the limit shape, and `src/primitives/assembly/draw.test.ts#draw limits report range findings and keep accepted authored values` checks zero is refused and a positive value is accepted. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitCount

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitCount` delegates once to `src/internal/primitives/draw/declareDrawLimitCount.ts#declareDrawLimitCount`, emitting a required whole unitless count with least and optional most bounds and the stated reason. It neither rounds nor raises an invalid count; the value passes to the compiler unchanged.

`packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` check whole-count limits and report invalid values at their path. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks bounded and unbounded limit payloads, and `src/primitives/assembly/draw.test.ts#draw limits report range findings and keep accepted authored values` checks 2.5 is refused and 2 is accepted. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitAngle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitAngle` delegates once to `src/internal/primitives/draw/declareDrawLimitAngle.ts#declareDrawLimitAngle`, emitting a required closed degree range with the stated minimum, maximum and reason. It performs no wrapping, normalization or comparison of the angles.

`packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` compare authored angles against the stated stops. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks the limit payload, and `src/primitives/assembly/draw.test.ts#draw limits report range findings and keep accepted authored values` checks 60.001 degrees is refused. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeDraw.ts#AutoMovieArchetypeDraw.limitRange

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limitRange` delegates once to `src/internal/primitives/draw/declareDrawLimitRange.ts#declareDrawLimitRange`, emitting the stated unit, minimum, maximum and reason with optional openness, whole-count and required rules spread unchanged. Named bounds, constant expressions, reversed bounds and invalid options remain authored for the compiler.

`packages/geometry/src/internal/model-draw/constrainDraw.ts` and `packages/geometry/src/internal/model-draw/drawModel.ts#drawModel` validate bounds and authored measurements and report findings. `src/primitives/assembly/draw.test.ts#draw constructors preserve ordinary nodes, symbolic measures and faulty values` checks open, required and reversed range payloads, and `src/primitives/assembly/draw.test.ts#draw limits report range findings and keep accepted authored values` checks an endpoint excluded by an open range is refused while an interior value is accepted. Execution and independent review remain open.

- satisfied: true
