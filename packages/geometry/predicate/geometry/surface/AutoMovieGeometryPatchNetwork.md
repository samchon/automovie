# src/geometry/surface/AutoMovieGeometryPatchNetwork.ts#AutoMovieGeometryPatchNetwork.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryPatchNetwork.build](../../../src/geometry/surface/AutoMovieGeometryPatchNetwork.ts), through [buildPatchNetwork.ts](../../../src/internal/patch-network/buildPatchNetwork.ts), fills weighted disk patches between shared Bézier sides with quads. The caller supplies corners, curves, patches, held lengths and levels. The result is the mesh, the sampled sides and the sides whose count rose by one, or a refusal with the path of the offending input.

The rules read only incidence, counts and lengths, so they know no garment or body part. A curve belongs to one or two patches, which run along it in opposite directions. The only threshold is the published length limit of 1e-9 m. No production package calls the operation. It is part of the public SDK.

`src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#a saddle interpolates its centre and refines beyond two levels` and `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#a tent of six panels and a torso retain their seams through refinement` use unrelated shapes. `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#a free common seam changes once for two odd panels and fixed odd counts fail` checks parity and its refusal. None of them has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each curve is sampled once and its row serves every incident patch. Without holds the length solver is not called. With zero levels nothing is refined and no final length is measured again. No mass is computed.
- Shape construction: A side is a Bézier curve through its two corners, evaluated by de Casteljau's scheme at even parameters. [fillPatch](../../../src/internal/patch-network/fillPatch.ts) emits strips of quads on the side rows themselves, so a seam has one set of vertices. [refinePatchNetwork](../../../src/internal/patch-network/refinePatchNetwork.ts) keeps the side rows and makes four quads from each one, with one midpoint per undirected edge of the whole network.
- Spatial queries: Incidence gives every neighbour. There is no proximity search and no nearest tie.
- Coupling: Parity is a sweep over a spanning forest of the patches, linear in patches and sides. Interior points of one patch depend on its rim alone, so [smoothPatch](../../../src/internal/patch-network/smoothPatch.ts) solves each patch by itself. One factor serves the three coordinates and all weights. Held paths affect each other only through common vertices. [holdPatchLengths](../../../src/internal/patch-network/holdPatchLengths.ts) groups them by those and solves groups of sizes b with the sum of b squared matrix entries instead of the square of the total. A path without partners needs no iteration, because one dilation multiplies all its chords by one ratio.
- Numerical decisions: A patch whose chart has a triangle without positive area is refused. Negative cotangent weights can give a slightly negative joint weight inside a patch. It is set to zero before the row is normalized, and a row without positive support is refused.
- Approximation: A held length is accepted only when the published polyline lies within 1e-9 m of it, measured on the final positions and again after refinement. The coupled solve stops at a tenth of that. It descends from the drawn lengths, so a refusal says that this descent missed a length. It does not prove that no network has these lengths.

A held path is resized about the mean of its vertices. A side outside the path that ends at one of its corners keeps its controls and follows the corner. Moving the ends of a Bézier side of degree n by a and b moves its point at t by (1 - t)^n a + t^n b. The solver adds exactly that, so every side remains its own curve. A side that another path of the group measures moves in every trial, and the others move once at the end.

`src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#two held paths reach 0.60 and 0.85 metres together while conflicting lengths fail` compares lengths with the promised 1e-9 m after one refinement. `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#held paths that cross at a corner reach both lengths` and `src/internal/patch-network/holdPatchLengths.test.ts#two bent paths through one vertex reach both lengths within a nanometre` solve coupled paths to the same limit. `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#a side beside a held path stays the curve of its own controls between the moved corners` compares free sides with their curve. No case loses a length by refinement. The cited cases have not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One row of samples serves both directions of a side. The solver records each moved vertex once per group and restores it from its first place before every trial, so no trial builds on another. The operation keeps no state and writes into no input, so a repeated or restored input evaluates the same steps on the same numbers. The network is small and drawn once per change, so there is no retained index to refit.

`src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#samples each shared seam curve once, skips hold solver when holds omitted, and preserves edit/undo parity` counts control reads without holds and compares an undone edit. The same comparison with holds has no case.

- satisfied: true
