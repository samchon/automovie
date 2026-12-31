# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.assembleUse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`assembleUse` lets a caller hand `src/internal/part-model/resolvePartSpace.ts` the finished model of one use, by the bound use and its path. Compiler assembles and keeps such models, and Geometry places them. `undefined` asks for the assembly here. A result with errors may still bring a model, which is placed.

`src/internal/part-model/resolvePartSpace.test.ts#takes settled assemblies at their own paths across replacement edits` and `#scopes a settled installation like a fresh assembly while sharing its shapes` would fail if an answer were placed under another path or differed from a fresh assembly. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An answer is taken before anything is assembled, so it costs no form and no mass here.
- Shape construction: Reviewed and applied. The shapes of the answer are shared and placed by the frame of the use.
- Spatial queries: Reviewed and inapplicable. The path chooses the answer. The fit of an opening into its wall follows separately.
- Coupling: Reviewed and applied. The findings of the answer get the path of the use in front, or one more step where they already name a dependency.
- Numerical decisions: Reviewed and inapplicable. Whether an answer exists decides, and no number.
- Approximation: Reviewed and inapplicable. The model is used as it is.

`src/model/AutoMovieGeometryModel.test.ts#resolvePartSpace, prepareOpeningBlockers, preparePartOpeningPassage, evaluatePartOpeningPassage, and install support callbacks, reuse, and edit/undo parity` answers `undefined` only and so covers the fallback alone.

Cases still due: an answer with an error, a warning and a model, with their paths compared with those of an assembly here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

With this callback nothing is taken over from an earlier space, because Geometry cannot tell what the answer depends on. The caller keeps the models. Within one request a placed copy keeps its model, so a second question about it does not ask again.

Cases still due: a space where some uses are answered and others assembled here, compared with a fresh one after an edit and its undo.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCompiled` gives the finished record of a reference inside a placed model. It gets the name, the path inside the model and, apart from it, the path of the model in the space. The same name can so stand for different records in two rooms. Null falls back to the declaration.

`src/internal/part-model/resolvePartSpace.test.ts#passes the distinct space segments to both readers when a name contains a slash` would fail if the two paths were joined to one text. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An answered reference builds no form and sums no mass below itself.
- Shape construction: Reviewed and applied. The record is placed with the scale that its shapes already have.
- Spatial queries: Reviewed and inapplicable. Names and paths choose the record.
- Coupling: Reviewed and applied. An assembly that asked this callback is marked as dependent on its path and is not reused at another place. One that did not ask can be.
- Numerical decisions: Reviewed and inapplicable. Paths are compared as lists of names.
- Approximation: Reviewed and inapplicable. The record is used without a fit.

The public model case asks the callback in a nested place and checks only that it was asked.

Cases still due: the placed ports and sizes of an answered record compared with the same part built from its declaration, in two rooms with different answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One assembly indexes each distinct record once. With the callback nothing is taken over from an earlier space, for the same reason as with `assembleUse`.

Cases still due: the calls and results for one answered and one unanswered name after a path is changed and changed back.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCopy` gives the bound use of one copy, either of a placed model or inside it. For a copy of a placed model the first path holds one joined name and the second the separate names. For a copy inside a model the first is its path there and the second the path of the model. Null takes the declared copy.

`src/internal/part-model/resolvePartSpace.test.ts#shares overridden copy bindings across rooms while preserving edits, paths and detail` would fail if one copy got the use of another. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A copy is resolved when its frame or its ports are first needed, and only the chosen use is assembled.
- Shape construction: Reviewed and applied. Copies with one use share their assembly and its shapes. Another use keeps its own size, material and ports.
- Spatial queries: Reviewed and inapplicable. A key chooses the copy and its frame.
- Coupling: Reviewed and applied. The chosen use and its model are kept together, so both always belong to each other. An inner copy that asked the callback marks its assembly as dependent on its path.
- Numerical decisions: Reviewed and inapplicable. Keys are compared as names, and one with a slash stays one name in the separate path.
- Approximation: Reviewed and inapplicable. A use is taken as it is.

The public model case answers null only, which covers the declared copy.

Cases still due: two copies whose joined names agree while their separate names differ, with different answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A placed copy is assembled at most once per request. `src/internal/part-model/resolvePartSpace.test.ts#reuses keyed-copy assemblies O(1) across N vs 2N repeated rooms and incremental re-resolves` counts this without a callback and would fail if the assemblies grew with the rooms.

Cases still due: the count with the callback, for unequal answers, for null and after an answer is changed and changed back.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.scaleOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`scaleOf` tells `src/internal/part-model/resolvePartSpace.ts` the uniform scale of a use whose reference was bound before, because the bound shapes no longer show it. Occurrences and openings both ask by path. Without an answer the scale of the use counts.

`src/internal/part-model/resolvePartSpace.test.ts#uses one house at two scales` covers stated scales, and the public model case answers `undefined`. Compiler supplies the scales in `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts`, where the bound tree keeps them by path. A case with a supplied scale, the suites and an independent review are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The answer is one number per occurrence or opening and needs no shape and no mass.
- Shape construction: Reviewed and applied. The number is stated in the result and is not applied to the shapes, which have it already.
- Spatial queries: Reviewed and inapplicable. The path names the use, and no size is measured to guess a scale.
- Coupling: Reviewed and applied. A supplied number comes before the one of the use.
- Numerical decisions: Reviewed and applied. The interface asks for a positive scale, and a wrong scale in a declaration is refused when it is bound, before it can be supplied here. One changes no size and is left out of the result, as is a number that is not a positive one.
- Approximation: Reviewed and inapplicable. No scale is estimated.

Cases still due: a supplied scale, one, `undefined` and a wrong number, each with the stated scale and the unchanged corners compared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is prepared for the answer, and nothing is kept of it. With the callback nothing is taken over from an earlier space.

Cases still due: the calls per path, and a result with the callback compared with the same space of stated scales.

- satisfied: true
