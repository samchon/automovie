# src/primitives/garment/AutoMovieArchetypeGarmentSite.ts#AutoMovieArchetypeGarmentSite.ledge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ledge` forwards to `declareLedge` in `src/internal/primitives/garment-site/declareLedge.ts`, which returns the authored input with only the discriminant `type: "ledge"`. The helper imports only `IAutoMovieGarmentSite` from `@automovie/interface`, reads no other builder, and performs no placement, frame, extent or tolerance calculation. The authored `at`, `stops`, `when`, `side` and `id` pass unchanged.

Geometry owns the site place in `src/internal/garment-cut/cutSite.ts` and `src/internal/garment-cut/cutGarment.ts`: it resolves the run or line, rejects an unknown run or an invalid stretch, checks each stop closure against the cut closures in declaration order, and reports missing closures. Compiler session layer code resolves the cut from the dressing wearer.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSite.ts#AutoMovieArchetypeGarmentSite.surface

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`surface` forwards to `declareSurface` in `src/internal/primitives/garment-site/declareSurface.ts`, which returns the authored input with only the discriminant `type: "surface"`. The helper imports only `IAutoMovieGarmentSite` from `@automovie/interface` and performs no area, orientation, frame or fitting calculation. The outline, cloth side, condition and optional stops remain the caller's values.

Geometry owns the outline and place in `src/internal/garment-cut/cutSite.ts` and `src/internal/garment-cut/cutPlace.ts`: it checks the counterclockwise outline and projects the surface onto the sewn cloth.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSite.ts#AutoMovieArchetypeGarmentSite.socket

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`socket` forwards to `declareSocket` in `src/internal/primitives/garment-site/declareSocket.ts`, which returns the authored input with only the discriminant `type: "socket"`. The helper imports only `IAutoMovieGarmentSite` from `@automovie/interface` and performs no depth evaluation, mouth search or frame calculation. The mouth, depth coordinate and optional side pass unchanged.

Geometry owns the mouth and positive depth check in `src/internal/garment-cut/cutSite.ts`, and places the mouth or face in `src/internal/garment-cut/cutPlace.ts`. An unknown opening is reported at its site instead of being repaired.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSite.ts#AutoMovieArchetypeGarmentSite.passage

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`passage` forwards to `declarePassage` in `src/internal/primitives/garment-site/declarePassage.ts`, which copies the authored `IAutoMovieGarmentDeclaration.IPassage` without validation or measurement. The helper imports only `@automovie/interface` and keeps the opening name, girth, optional stretch and optional fit object unchanged, including invalid bounds and missing references.

Geometry owns the rim length, stretch extension and fit checks in `src/internal/garment-cut/cutGarment.ts` and reports an unavailable opening or invalid girth there. Compiler session code supplies the measured wearer sections and layer states.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSite.ts#AutoMovieArchetypeGarmentSite.hold

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hold` forwards to `declareHold` in `src/internal/primitives/garment-site/declareHold.ts`, which copies the authored `IAutoMovieGarmentDeclaration.IHold`. The helper imports only `@automovie/interface` and performs no rim lookup, level evaluation or depth check. The opening, optional ring name, coordinate level and optional depth pass unchanged.

Geometry owns the rim existence, nonnegative depth and level figure evaluation in `src/internal/garment-cut/cutGarment.ts`; the compiler and dressing provider apply the resolved hold to the selected wearer.

- satisfied: true
