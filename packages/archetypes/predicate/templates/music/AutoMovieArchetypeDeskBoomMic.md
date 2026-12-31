# src/templates/music/AutoMovieArchetypeDeskBoomMic.ts#AutoMovieArchetypeDeskBoomMic.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDeskBoomMic.part` delegates once to `src/internal/templates/desk-boom-mic/declareDeskBoomMicPart.ts#declareDeskBoomMicPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeDeskBoomMic.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `build` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions (`lowerLength` via `sqrt`/`sum`/`power` without any `drawn` wrapper) into the desk clamp jaws/spine, articulated `baseYaw`/`lowerPitch`/`upperPitch`/`headTilt`/`popRemoval` joints, arms, drawn springs, shock ring, cords, microphone, pop filter and `deskClamp`/`armGrip`/`micMount`/`popFilterFace` sites. Geometry, kinematics, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
