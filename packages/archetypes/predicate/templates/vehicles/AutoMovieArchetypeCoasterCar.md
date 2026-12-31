# src/templates/vehicles/AutoMovieArchetypeCoasterCar.ts#AutoMovieArchetypeCoasterCar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/coasterCar/declareCoasterCarPart.ts` and `src/templates/vehicles/AutoMovieArchetypeCoasterCar.ts`) with full parity to `src/internal/ride-vehicles/declareCoasterCarPart.ts`, `COASTER_CAR_{BUILD,COLORS,REFERENCE}.ts` and `coasterCarRoom.ts`: exact reference dimensions and build constants, chassis, floor with `boarding` site, front/side panels, stock or slotted `seat` assembly, fixed front/rear axles, 4 spoked/revolved nylon wheels with independent endless spin hinges and rail rolling bands, optional stock or slotted `restraintPart` lap bar with `restraintRelease` latch coupling, `mirrorSides` symmetry, native assembly-level `draw` clearance constraints (`floorHeight - wheelDiameter`, doorway length, seat panel/threshold/length) and `seatAside` limit. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

- satisfied: true
