# src/templates/spine/AutoMovieEnvironmentSpine.ts#AutoMovieEnvironmentSpine.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareSpine.ts`, which declares one child with a `path` repeat through public `Space.compose`. The author states the course, an optional spacing, the ordered keys, the cell and any replacements. The template takes no point on the course and does not test whether the keys fit.

`resolvePartSpace.ts` in Geometry walks the course, places each key and carries the local up direction. It reports a course without finite length at `relation.path`, a spacing that is not finite and positive at `relation.spacing`, and keys that reach past the end. The other children of an enclosing space remain.

`src/internal/templates/childFields.ts` copies the cell's name, space, seed, values, bindings, scale, ride and location, leaving out a former placement. Each member has the path `[cell, key]`. Its draw follows that path, so exchanging two keys exchanges their places and leaves each with its own dimensions. `bindPartSpace.ts` binds a replaced key from its own space only. A pose names one member, so the controls of the others are not addressed.

`Spine.compose rejects invalid spacing and short courses beside another child`, `Spine.compose keeps the child draw and dimensions when placing a reused child` and `Spine.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` cover the faults, draws and riding cells. `src/internal/test/matrix/modifiers.test.ts` covers spacing and many keys, and `turned spine carries local up round the rim of a rotating ring` in `namedPlaces.test.ts` beside it covers orientation. `Spine.compose poses one replaced cell apart from the controls of its siblings` in `src/internal/test/controlIsolation.test.ts` operates each member alone.

The clause is satisfied by a declared path relation whose solution lies in Geometry. A run of the cases above, independent review and CI are still required.

- satisfied: true
