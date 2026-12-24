# Declarations

## Test a pass for generality

Every combination the authoring types allow compiles, unless it needs a physical law that is missing. Test each pass, constant and table you add or change:

- Rename the action, the bodies and their joints in a declaration and its rigs. Only the names in the result may change.
- Reorder alternatives and independent statements. The result must not change, so choose by a measure and break a tie by geometry or time, never by the place in a list.
- Trace each number to a declared value, the rig, a cited law or a [pose tolerance](../solving/tolerances.md). A number with none of these origins is [hardcoded](../../../../../.agents/skills/development/implementation.md#design).

## Add an operation

1. Look for a combination of existing operations that declares the outcome. If a feasible combination is missed, correct the pass that misses it and add no operation.
2. Name a missing operation after the outcome it declares, never after the action that first needs it. Declare its types under [the type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type).
3. Express it in the terms the existing passes read. Extend a pass only for what those terms cannot carry.

## Bind a declaration

- Validate every branch without running templates or reading live inputs, also a branch that is never selected.
- Mend a structural error by the least change: take the nearest value of a range, or leave out the field and then the statement that holds the fault. Compile the rest and report every error as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).
- Leave out the edge that closes a recursive call or an unsolved dependency cycle, and show the closed path. Settle mutually dependent poses inside one query.
- Report a live value that feeds an argument fixed at preparation, at the offending binding.
