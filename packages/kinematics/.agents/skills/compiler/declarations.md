# Declarations and dependencies

## Test a pass for generality

Every combination the authoring types allow compiles, unless it needs a physical law that is missing. A pass depends on no single action or body. Test each pass, constant and table you add or change:

- Rename the action, the bodies and their joints in a declaration and its rigs. Only the names in the result may change.
- Trace each number to a declared value, the rig, a cited law or a [pose tolerance](../solving/tolerances.md). A number with none of these origins is [hardcoded](../../../../../.agents/skills/development/implementation.md#design-and-implementation).

## Add an operation

1. Look for a combination of existing operations that declares the outcome. If a feasible combination is missed, add no operation. Correct the pass that misses it, for every combination it wrongly misses.
2. Name a missing operation after the outcome it declares, never after the action that first needs it.
3. Declare its types under [the type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type). Name shared instants by reference to their owning clock.
4. State the operands, binding stages and result. Include every read, write, unit, frame, guard and effect.
5. Express the operation in the terms the existing passes read. Extend a pass only for what those terms cannot carry. Use the model, environment and physics services for their own products.
6. Return a finding as data, so other work can continue.

A service reads only its declared inputs. Only the compiler dispatches compiler services.

## Bind each call

Index a shared definition once by content. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep a repeat as one command. Unfold the next occurrence when its selector or count has the results it needs. Pass each carried result to the next iteration from an explicit seed.

## Validate before pruning

Validate the structure of every branch without running templates or reading live inputs, also in a branch that is never selected. Mend a structural error by the least change: take the nearest value of a range, or leave out the field and then the statement that holds the fault. Compile the rest and report every error as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

Leave out the edge that closes a recursive call or an unsolved dependency cycle, and show the closed path from consumer through prerequisites back to itself. Reusing a completed definition is legal.

Settle mutually dependent poses inside one compiler query.

Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate the stage of each output through arithmetic and nested calls.

Report a sample-time value that feeds a fixed argument at the offending binding. Defer a legal sample-time dependency to the prepared playback reader.
