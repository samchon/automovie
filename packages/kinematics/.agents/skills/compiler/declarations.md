# Declarations and dependencies

These rules govern the compiler.

Expose each operation's ordered inputs, outputs, units, frames, intervals, guards and effects through public commands.

## Add an operation

If an existing operation can state the outcome but its service refuses a valid input, extend that service.

1. Name the operation after the outcome it declares, never after the action that first needs it.
2. Add a discriminated variant to the owning union in `@automovie/interface`. Name shared instants by reference to their owning clock.
3. State the operands, binding stages and result. Include every read, write, unit, frame, guard and effect.
4. Bind the operation to one compiler service. Record the reads that produced its answer and findings. Use the model, environment and physics services for their own products.
5. Return a refusal as data, so other work can continue.

A service reads only its declared inputs. Only the compiler dispatches execution services.

Preserve the order and identity of state observations. Never share or reorder observations that can differ.

## Bind each call

Index a shared definition once by content. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep a repeat as one command. Unfold the next occurrence when its selector or count has the results it needs. Pass each carried result to the next iteration from an explicit seed.

Keep readers and functions out of declaration data. Record state reads through the compiler.

## Validate before pruning

Validate every branch without running templates or reading live inputs. Check for duplicate declarations, missing or mistyped references, incompatible frames and incomplete choices.

Report independent structural errors in source order with path, value, reason and correction.

Reject recursive calls and unsolved dependency cycles. Show the closed path from consumer through prerequisites back to itself and locate the closing edge. Reusing a completed definition is legal. Resolve a coupled clock as one schedule. Settle mutually dependent poses inside one compiler query only when the declaration supplies a supported policy and round count.

Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate the stage of each output through arithmetic and nested calls.

Report a sample-time value that feeds a fixed argument at the offending binding. Defer a legal sample-time dependency to the compiler's prepared reader.
