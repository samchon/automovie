# src/templates/music/AutoMovieArchetypeMicrophone.ts#AutoMovieArchetypeMicrophone.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMicrophone.part` delegates once to `src/internal/templates/microphone/declareMicrophonePart.ts#declareMicrophonePart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeMicrophone.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `kind`, `size`, `top`, `foot`, `build`, `cable` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions (including symbolic `sin`/`cos` for the desk stand gooseneck arc) into the handheld, boom/straight floor stand (with `heightLock`/`tiltLock` brake couplings), lavalier (with jaw stop, yielding cord cable and `cableEnd` site), or desk stand (with follower gooseneck chain and sliding `muteButton`). Geometry, dynamics, couplings, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
