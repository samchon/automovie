# Declarations and dependencies

## Add an operation

1. Name the operation after the outcome it declares, never after the action that first needs it.
2. Add a discriminated variant to the owning union in `@automovie/interface`. Name shared instants by reference to their owning clock.
3. State the operands, binding stages and result. Include every read, write, unit, frame, guard and effect.
4. Bind the operation to one compiler service. Record the reads that produced its answer and findings. Use the model, environment and physics services for their own products.
5. Return a refusal as data, so other work can continue.

A service reads only its declared inputs. Only the compiler dispatches compiler services.

## Bind each call

Index a shared definition once by content. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep a repeat as one command. Unfold the next occurrence when its selector or count has the results it needs. Pass each carried result to the next iteration from an explicit seed.

## Validate before pruning

Validate the structure of every branch without running templates or reading live inputs. A structural error refuses the declaration even in a branch that is never selected. Check for duplicate declarations, missing references, references to the wrong kind of target, incompatible frames and incomplete choices.

Report independent structural errors as [findings](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

Reject recursive calls and unsolved dependency cycles. Show the closed path from consumer through prerequisites back to itself and locate the closing edge. Reusing a completed definition is legal.

Settle mutually dependent poses inside one compiler query only under a supported policy, and accept or report the result under [solve and search](../../../../../.agents/skills/optimization/solving.md#accept).

Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate the stage of each output through arithmetic and nested calls.

Report a sample-time value that feeds a fixed argument at the offending binding. Defer a legal sample-time dependency to the prepared playback reader.
