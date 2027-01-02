# src/templates/vehicles/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeScenicShip.part` delegates to `src/internal/templates/scenicShip/declareScenicShipPart.ts#declareScenicShipPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Host `Math.ceil`/`Math.floor`/`Math.max`/`Math.min` calculations were removed; rail posts, yards and rowing benches use symbolic `AutoMovieArchetypeMeasure` interpolation and compiler-checked count limits, leaving geometry, placement, joints, contact, mass and findings to `@automovie/compiler`, `@automovie/geometry`, `@automovie/kinematics` and `@automovie/physics`; Motions retains animation timing and paths.

- satisfied: true
