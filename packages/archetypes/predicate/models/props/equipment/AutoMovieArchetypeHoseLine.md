# src/models/props/equipment/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow hose meets a hollow nozzle at a metal coupling, and a bail with two arms on an axle straddles the nozzle. Water and its reaction are not part of the declaration. The hose bends only at one ball behind the coupling and stays straight along its run. The compiler has no part that bends along its length, and the `@todo` on `createHoseLineArchetype` marks the place; with one, the run is declared as a single bending part.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Seventeen sizes are one authored line's, and the author may state any of them. Three rows share the length among tail, backup and nozzle, and the nozzle between hand and bail. That the bail clears the nozzle, shut and open, is a relation between the two parts which the compiler checks.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests run the hose to its bend behind the coupling, swing the bail back over the nozzle and end it ahead of the operator's hand, and let the backup keep the hose while the nozzle turns. Cases open the bail of a booster line of its own sizes and report six lines that nobody could couple or hold. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
