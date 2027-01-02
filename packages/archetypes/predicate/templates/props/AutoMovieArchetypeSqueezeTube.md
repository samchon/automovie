# src/templates/props/AutoMovieArchetypeSqueezeTube.ts#AutoMovieArchetypeSqueezeTube.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` passes `params` to `src/internal/templates/squeeze-tube/container-parts/selectSqueezeTubePart.ts#selectSqueezeTubePart`. The selector supplies the reference, maker sizes and `GROOMING_PROP_DRAW_TUBE_LENGTHS` under `LENGTHS` to `declareSqueezeTubePart`. The draw uses the selected diameter and a symbolic midpoint for the length unless the author supplies those measurements. A specimen requires both. The declaration places the squeeze law on the barrel, keeps the nozzle fixed and mounts `capGrip` on the turning cover. Geometry evaluates the sizes, mass and hinge travel. Physics evaluates the squeeze law.

- satisfied: true
