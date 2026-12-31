# src/templates/props/tool/AutoMovieArchetypeWoodworkingTool.ts#AutoMovieArchetypeWoodworkingTool.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/woodworkingTool/declareWoodworkingToolPart.ts#declareWoodworkingToolPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. `IPartParams` types all `Dimension` keys explicitly without an index signature. For `measuringTape`, `bladeExtension` drives the real slide joint on `leaf0`, each additional leaf `leaf1..leaf{N-1}` mounts as a follower slide coupled via `AutoMovieArchetypeCoupling.follow` (`leaf${i}Follows`, ratio `(i + 1) / leafCount`), `bladeLock` drives the real slide joint on `button`, and `draw.limits.leaves` constrains `leaves` to `1..64` (emitting zero blade leaves when invalid). For `chisel`, `ferrule` and `neck` are composed between `handle` and `blade`; for `sandingBlock`, `block` and `sheet` expose `grip` and `gritFace`.

- satisfied: true
