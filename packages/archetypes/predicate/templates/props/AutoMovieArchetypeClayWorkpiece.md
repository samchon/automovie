# src/templates/props/AutoMovieArchetypeClayWorkpiece.ts#AutoMovieArchetypeClayWorkpiece.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored stage, dimensions, mass, profile, colour and `later` stages to `src/internal/templates/clayworkpiece/declareClayWorkpiecePart.ts#declareClayWorkpiecePart`. The helper composes profiled `floor` and `wall` tube leaves from `PROFILES` and wet-clay density (`1800` kg/m³) or allocated `totalKg`, emits `AutoMovieArchetypeDraw.draw` solve laws (`AutoMovieArchetypeMeasure.solve`) for `stretchTo` stages preserving cross-sectional area times height, upgrades both leaves to `AutoMovieArchetypeFormMorph.part` when `later` is supplied with `follows: { solid: true, ports: true, mass: "kept" }`, declares `worked` and `floorWorked` channels coupled via `AutoMovieArchetypeCoupling.follow`, and exports all six contact sites (`mount`, `inside`, `leftOuterWall`, `rightOuterWall`, `innerEdge`, `rimTop`). No local solve, geometry evaluation or legacy/private import is used; the compiler and engine evaluate the draw, morph, coupling, matter and sites.

- satisfied: true
