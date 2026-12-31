# src/templates/AutoMovieArchetypePosed.ts#AutoMovieArchetypePosed.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declarePosedPart.ts#declarePosedPart`. The helper creates one frame per declared body with its authored ports and sites, mounts each member by a fixed join using its authored place, adds joint ports on the named bodies, converts authored joints with `src/internal/templates/mountJoint.ts#mountJoint` and public `AutoMovieArchetypeCoupling.follow/stroke`, emits conditional variants for locked joints, and forwards publication maps, couplings and faults to `AutoMovieArchetypePart.assemble`. No pose, transform, joint angle, clearance, mass or compatibility is solved locally. The compiler and geometry owners evaluate placements, joints, couplings and findings. Only authored bodies, joints and optional publications are emitted. `src/templates/posed.test.ts` and `src/templates/mountParts.test.ts` cover turned doors, unplaced bodies, symbolic places, followers and locks; execution and independent review remain unverified here.

- satisfied: true
