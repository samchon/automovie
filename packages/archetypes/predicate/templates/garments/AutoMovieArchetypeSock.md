# src/templates/garments/AutoMovieArchetypeSock.ts#AutoMovieArchetypeSock.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates once to `src/internal/templates/garments/AutoMovieArchetypeSock/garment-sock/declareSock.ts#declareSock`, which composes `@automovie/interface`, public `AutoMovieArchetypeGarmentBlock.sock` (from `src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts`), public garment primitives (`AutoMovieArchetypeGarmentPiece`, `AutoMovieArchetypeGarmentDraft`) and the owned `sockTrims` helper. Sock style (`closed`, `openToe`, `footless`), symbolic `Formula` foot and leg measures, profile stations, cuff band, heel/toe guards, fabric, density, allowance, segments, passages and spacing pass into block, piece, seam, overlay, hold, site and limit declarations; no foot geometry, fit, clearance, mass or repair is evaluated locally. Geometry and Physics own cutting, fit and findings.

- satisfied: true
