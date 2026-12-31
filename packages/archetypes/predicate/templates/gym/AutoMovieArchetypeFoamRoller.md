# src/templates/gym/AutoMovieArchetypeFoamRoller.ts#AutoMovieArchetypeFoamRoller.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareFoamRollerPart.ts#declareFoamRollerPart`. That helper emits one `roller` body via `declareStandingBodies` with a solid or bored `roundRod` oriented by `PART_FRAMES.Y_TO_POS_X_ROLL`, `{ type: "measured", kg: massKg }`, `dressOf(STRENGTH_DRESSES.foamRoller, "roller")`, `top` rectangle site, symmetric `leftGrip`/`rightGrip` span sites with `holds: { turnX: { type: "open" } }`, one `declareMirrorSymmetry` entry pairing the grips, and optional `pressed` in `rig.materials`. All authored dimensions (`length`, `diameter`, `bore`), `massKg`, `material`, `color` and `pressed` pass unchanged using only symbolic `MEASURE.times` expressions. `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate the hollow or solid cylinder, sites, mirror symmetry and pressed material response.

- satisfied: true
