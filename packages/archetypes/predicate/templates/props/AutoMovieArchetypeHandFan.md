# src/templates/props/AutoMovieArchetypeHandFan.ts#AutoMovieArchetypeHandFan.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHandFan.part` delegates to `declareFoldingFanPart` (`src/internal/templates/hand-fan/hand-prop-parts/declareFoldingFanPart.ts`) or `declarePaddleFanPart` (`src/internal/templates/hand-fan/hand-prop-parts/declarePaddleFanPart.ts`) depending on `params.kind`. All private helpers live exclusively under `src/internal/templates/hand-fan/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareFoldingFanPart` resolves sizes via `ownSizes` (dropping mass when `ribs`, `stickLength`, or `build` change), builds the rivet pin, extruded guard blades (`rib0`, `rib{blade.last}`) with high-detail `fanBladeForm`, and a nested `inner` group whose count is stated once for all intermediate blades. Each inner blade declares a follower hinge coupled to `spread` via `followingJoint("rib{inner}", "spread", ratio)` where `ratio` is a symbolic `quotient`. Sites expose `grip`, `tip`, and `face` (attached to the middle blade when present). `declarePaddleFanPart` emits wood `handle` and `spine` plus paper `blade` (`kgPerM3: COVERED`) with `grip`, `tip`, and `face` sites. Both apply `dressPieces`/`HAND_FAN_DRESS`.

The Model Compiler and geometry/physics engines evaluate group expansion, coupled fan angles, blade outlines, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores occur. Only the chosen fan kind is built and inner blades share one group definition.

- satisfied: true
