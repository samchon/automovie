# src/primitives/garment/AutoMovieArchetypeGarmentDraft.ts#AutoMovieArchetypeGarmentDraft.draft

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`draft` forwards to `declareDraft` in `src/internal/primitives/garment-draft/declareDraft.ts`. That helper imports only `@automovie/interface`, its own `normalizeGroup.ts` and `garmentGroupBodies.ts`, and the `AutoMovieArchetypeGarmentDraft` input type. It concatenates each authored field in order: figures, unknowns, solving steps, pieces, seams, overlays, folds, closures, finishes, passages, holds, sites, solids and limits. The optional garment fields `fabric` and `spacing`, the explicit location, id and density pass unchanged. The readable name defaults to the id only when the caller omits it. Port keys on contributions stay available to the caller and are not copied to the declaration. `normalizeGroup.ts` recursively ignores private group ports while preserving count, index and body order; it expands no count and evaluates no condition.

Geometry owns group expansion in `src/internal/garment-cut/expandGarmentGroups.ts`, cut evaluation in `src/internal/garment-cut/cutGarment.ts`, and figure evaluation in `src/internal/garment-cut/evaluateFigures.ts`. A fractional group count reaches the compiler unchanged and yields its ordered range finding while independent contributions remain. `assembles parts in authored order, defaults the name and strips private block ports` and `keeps a fractional group count and independent pieces for compiler findings` in `src/primitives/garment/garmentDraft.test.ts` cover order, default name, port removal, nested groups and the faulty count. Those cases are written and have not run on this revision; independent review and CI remain outstanding.

- satisfied: true
