# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`crouch` delegates through `goes` in `AutoMovieMotionKneel.ts` to `kneelWays.crouch` in `src/internal/whole-body/kneelWays.ts`, accepting either a caller-authored `{ flat, knee, leans }` object or a named dimensionless joint-angle depth preset (`LOWS`: `half`, `seat`, `deep` in degrees, valid for any rigged person). `knee` and `leans` are named once via `sharedNumber`, `ground` is shared via `sharedFrame`, and authored `still`, `braced` and `seconds` (`lowers`, `holds`, `rises`) produce one public `AutoMovieMotionPassage.course` with optional `kept` and `stood` beats omitted when `holds === 0` or `rises === null`. `goes` destructures only `{ positions, contacts }`, omitting the helper's legacy `balanced` array so no balance simulation or local arithmetic is emitted.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`kneel` delegates to `kneelWays.kneel` in `src/internal/whole-body/kneelWays.ts`, mapping authored `side`, `on`, `leans`, `form`, `braced`, `rises` and `seconds` into a public `AutoMovieMotionPassage.course`. `sharedNumber` names form and lean values once, symbolic `sum` nodes declare half shifts, and `footing`, `footRaised`, `onPart`, `stanceOf` and `armBends` state frames, contacts and joint wishes from authored data; `FORM` is caller data and is not applied when the author passes `form`, and the helper's legacy `balanced` arrays are not forwarded to the course. No local JS arithmetic or action-name lookup is present. The compiler reads through `readStaging`; Kinematics resolves through `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

