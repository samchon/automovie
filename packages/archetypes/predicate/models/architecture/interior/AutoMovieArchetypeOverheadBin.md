# src/models/architecture/interior/AutoMovieArchetypeOverheadBin.ts#AutoMovieArchetypeOverheadBin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A shell open to the front carries a curved door on a hinge at its top edge, and a push latch rides on that door. All sizes are the author's, as no bin was read. The latch is a push button. The compiler has no interlock and no held end of travel, so pressing the latch does not free the door and nothing holds the open door up. A `@todo` on `createOverheadBinArchetype` names both.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Inner outlines are the outer ones less the wall. Rows over the sizes give the reasons a layout fails, such as a wall too thick for the rounded rear corners. That the flat latch is seated in the curved door is a law of this one door in `src/internal/overhead-bin/createOverheadBinArchetype.ts`, not a contact the compiler finds.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bin cases hang the underside at the mounting height, close the door without a slit, open it above the opening with the latch on it, and report a turn past the stop, a thick wall, a latch higher than the curved door seats and a latch pushed through the door. The test accepts that higher latch on a flatter door. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
