# Declarations and dependencies

Expose each operation's ordered inputs, outputs, units, frames, intervals, guards and effects through public commands.

## Bind each call

Index a shared definition once by identity. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep repeats compact and pass each carried result to the next iteration from an explicit seed.

Snapshot only declared data. Keep live readers separate. Even copying an object can invoke a getter or lose an observation.

## Validate before pruning

Validate every branch without running templates or reading live inputs. Check for duplicate declarations, missing or mistyped references, incompatible frames and incomplete choices.

Report independent structural errors in source order with path, value, reason and correction.

Reject recursive calls and dependency cycles before execution. Show the closed path from consumer through prerequisites back to itself and locate the closing edge. Reusing a completed definition is legal.

Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate the stage of each output through arithmetic and nested calls.

Report a live value that feeds a fixed argument at the offending binding. Pass the live reader explicitly if the consumer can defer the read.
