# src/model/IAutoMovieGeometryUnreadNamesInput.ts#IAutoMovieGeometryUnreadNamesInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` takes the id of a referenced model and gives its declaration to `src/internal/part-model/findUnreadNames.ts`, which looks for sizes, controls and joints that nothing reads. The caller owns the declarations and Geometry follows them. What an unknown model reads is unknown too, so the names passed to it count as read. An empty id, an answer of null and a missing resolver are treated alike.

Which names of a model depend on which others is part of planning the dependencies of a model, which Geometry owns. The operation reads declarations and keeps nothing between requests, so storing and looking up the declarations stays with the caller.

The answer is any part-model declaration, a leaf, an assembly or another reference, and no rule names a model. `src/internal/part-model/findUnreadNames.test.ts#a size reaches its reader through models whose root is a reference` follows one to three references, and `#two models that refer to each other give the same answer in both orders` follows a ring.

`src/internal/part-model/findUnreadNames.test.ts#resolves registered part-model references, propagates bindings, handles cycles and preserves partial results` would fail if a reference were not followed, a ring did not end or a missing id hid the other findings. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A tree without references asks for nothing. A variant that is not chosen is skipped, so its references are not asked for.
- Shape construction: Reviewed and inapplicable. Declarations and bindings are read, and no shape or mass is needed.
- Spatial queries: Reviewed and inapplicable. Names are reached along the declarations.
- Coupling: Reviewed and applied. The declaration is shared by id, while seed, sizes and choices stay with each use. An option is drawn from the seed and the sizes that binding hands on. A model gets one node for each received name that it reads, and its bindings, bodies and nested uses depend on that node. A received size replaces one that the root states, so the stated one depends on the received one. A model whose root is a reference hands every received name on. The share and the course of a use read the sizes of the assembly around it, and the slot reads those of the use first. This is the order in `packages/compiler/src/internal/session/part-model/bindPartTree.ts` and `src/internal/part-model/assemblePartModel.ts`.
- Numerical decisions: Reviewed and applied. Conditions compare the bound numbers of each use. No tolerance is involved.
- Approximation: Reviewed and inapplicable. The result is a set of names.

`#bounds work linearly at N and 2N and skips inactive variants, repeated course copies and repeated references` counts the visits, and `#keeps numeric selection local to each copy of the same reference` would fail if one copy decided for another.

A draw may declare a size to which nothing gives a value, or only a limit. `drawModel` leaves such a size out, and `bindPartTree.ts` hands nothing on. The analysis does the same. The name is not passed to the referenced model, and no constraint over it counts as active.

`#a size with a unit or a limit alone is not handed on and makes no row active` covers that size with and without a value. `#a size that the use hands on replaces the one that the model states`, `#the bindings of a model's root read the sizes that its use hands on` and `#the share and course of a reference read the assembly around it, and its slot the use first` cover the order of the sizes. `#each use draws an open option from its own seed and sizes` and `#a use without a seed draws by its path from the seed around it, and a copy by its key` cover the draws, whose options come from `resolveDraw` alone. `#a shared expression reads the names of the same one written out, with one visit of each node` gives one expression to two scopes of which one has its own size of that name. `#models that share one model visit it once, name what a written-out tree names and follow an edit back` compares references with the tree written out. None of them has run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One invocation keeps each answer by id, a missing one as null too, and drops them at its end. K references to D ids so take D calls instead of K. `src/model/AutoMovieGeometryModel.test.ts#resolveDraw, holdsChoice, evaluatePartExpression, findUnreadNames, measurePartFills, restExtent, and assembleModel satisfy contracts` counts one call for one reference, which cannot show the difference between D and K.

The analysis below a reference is kept by id, stated choices and the received names that the model declares. A model whose root is a reference hands the others on, so there all received names are in the key. The analysis is not kept where a condition or an open choice was met, since both read the sizes of the use and the choice its seed. Each use links its own names to the kept inputs.

Whether a size that the root states can be told as unread depends on the received names, which the key holds. It does not matter whether a use states or binds such a name, so two uses give the same findings in either order.

A reference back to a model that is being analysed ends there and counts the names passed to it as read. That holds only inside this model, so an analysis that met such a reference is not kept. The order in which two such models are used therefore does not change the findings. The price is that each use of a model in a ring is analysed again, and the visits grow with the number of orders in which the models of the ring can follow each other. Binding refuses a tree with a ring, so no model that can be built pays for it.

`src/internal/part-model/findUnreadNames.test.ts#an unknown model counts as reading what it is given and is asked for once` counts one call for two references to a missing id. `#models that share one model visit it once, name what a written-out tree names and follow an edit back` counts one call for each of three ids and one visit of the shared model, and changes a declaration and changes it back. `#one use that states a size and one that binds it give the same answer in both orders` and `#two models that refer to each other give the same answer in both orders` cover the order of the uses. None of them has run on the present source.

Cases still due: two uses that pass different names through a model whose root is a reference.

- satisfied: true
