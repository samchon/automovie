# src/templates/animals/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareBirdPart.ts#declareBirdPart`. When `build` is provided it delegates to `src/internal/templates/fauna/animal-parts/declareBirdBuildPart.ts#declareBirdBuildPart`, composing `trunk`, `head`, `bill`, `tail`, `<side>-arm-wing` / `<side>-hand-wing` (with `handWing.base` rotated via `Rx(+90)^T * R_w`, `out: [0, 0, -x]`, `along: [x, 0, 0]`, one `thickness` below `armWing`), `<side>-tibiotarsus` (anchored at hip socket `[0, 0, 0]` with `from` at `+tibiaHidden` and `to` at `-(1 - tibiaHidden)`), `<side>-tarsometatarsus`, `<side>-toes` (with `trunkY = -bellyDrop + legR` so soles rest at `y = 0`), sole sites and sagittal symmetry from authored bone lengths. Otherwise it composes the default limb-chain assembly. Geometry, Kinematics and Compiler evaluate shapes, joints, mass and findings.

Unresolved path: `src/internal/templates/fauna/animal-parts/declareBirdBuildPart.ts:73-80,296,303` computes tibia/tarsus trigonometry and joint axes locally; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
