# src/templates/sport/field/AutoMovieArchetypeStartingGate.ts#AutoMovieArchetypeStartingGate.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareStartingGatePart.ts#declareStartingGatePart`, composing counted `stall` groups with `frontBeam`/`rearBeam` (`tubeX`), `partition{stall}` (`matX`), `frontPost{stall}`/`rearPost{stall}` (`cappedPost`), outer-edge hinged paired front leaves `door{leaf.flat}Leaf` (`gateLeafFront`) and rear doors `rear{stall}Leaf` (`gateLeafRear`), `stall{stall}` floor pads and an `empty` bare frame via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeCoupling.follow`. Secondary front leaves declare `drive: "follower"` tied to leader `door0`. Authored `stalls`, `pitch`, `depth`, `height`, `doorHeight`, `doorFoot`, `partition`, `leafThickness`, `swing`, `massKg` and `colors` pass unchanged to the compiler, geometry, physics and kinematics owners.

- satisfied: true
