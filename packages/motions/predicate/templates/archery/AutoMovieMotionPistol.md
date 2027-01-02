# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`carry` composes public `AutoMovieMotionContact.hold`, `AutoMovieMotionClosing.close`, `AutoMovieMotionGrip.closes`, `AutoMovieMotionReach.bring`, `AutoMovieMotionAttention.attend` and `AutoMovieMotionPosture.show` on one clock via `raised` and `placeOf` in `AutoMovieMotionPistol.ts`. Grip closing delegates to public `AutoMovieMotionGrip.closes` with `AutoMovieMotionGrip.CUPPED` dimensionless opening angles and caller-authored `closing.depth` and `closing.spread` (shared once via `sharedNumber`), and `shapes` emits index-finger extension angles via `grip.bends`. Aimed sight placement uses public `aligned`, `aimed` and `beside` frames, while ready-carriage placement scales caller-authored leg shares symbolically through `limbsOf(body).legSpan` and `sum` without local arithmetic or physics.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fire` composes `raised`, `AutoMovieMotionPosture.play`, `AutoMovieMotionShooting.shoot` and `AutoMovieMotionReach.bring` on one clock, forwarding authored `travel`, `lock`, `breaks`, `recovers`, `stays`, `trigger`, `kick` and `shots` unchanged. Both hand closures delegate to public `AutoMovieMotionGrip.closes` with dimensionless opening angles and shared `depth`/`spread`, `placeOf` binds `reach` once with `sharedNumber` and emits public frame references, and `triggerDrawn` declares trigger contact and travel without local arithmetic or physics simulation.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

