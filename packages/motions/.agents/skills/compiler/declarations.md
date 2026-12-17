# Declarations and dependencies

These rules govern the compiler.

Expose each operation's ordered inputs, outputs, units, frames, intervals, guards and effects through public commands.

## Add an operation

If an existing operation can state the outcome but its service refuses a valid input, extend that service.

1. Name the operation after the outcome it declares, never after the action that first needs it.
2. Declare its type in `@automovie/interface`, with a literal `type`, and add it to the union of human operations, commands or laws. Leave the clock out of a human operation.
3. For a command or law, state its operands, inputs, binding stages and result in its [signature](../../../src/internal/motion-compiler/motionSignature.ts). State every read, write, unit, frame, guard and effect in its [resources](../../../src/internal/motion-compiler/resources/motionResources.ts).
4. Connect it to one service, where the compiler dispatches [human operations](../../../src/internal/motion-compiler/composition/prepareHumanOperand.ts) or [commands](../../../src/internal/motion-compiler/executeMotionBlock.ts).
5. Return a refusal as data, so other work can continue.

A service reads only the declared inputs. Under `src/internal/`, only the compiler and its services call a service.

Order an operation as a `barrier` only if it reads live state. The compiler cannot move or share a barrier.

## Bind each call

Index a shared definition once by identity. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep a repeat as one command instead of expanding it. Pass each carried result to the next iteration from an explicit seed.

Snapshot only declared data. Keep live readers separate. Copying an object can invoke a getter or lose an observation.

## Validate before pruning

Validate every branch without running templates or reading live inputs. Check for duplicate declarations, missing or mistyped references, incompatible frames and incomplete choices.

Report independent structural errors in source order with path, value, reason and correction.

Reject recursive calls and dependency cycles before execution. Show the closed path from consumer through prerequisites back to itself and locate the closing edge. Reusing a completed definition is legal.

Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate the stage of each output through arithmetic and nested calls.

Report a live value that feeds a fixed argument at the offending binding. Pass the live reader explicitly if the consumer can defer the read.
