# Declarations and dependencies

Expose each operation's ordered inputs, outputs, units, frames, intervals, guards and effects through public commands. Follow the caller through its branches to the actual producer. A prepared argument has already incurred its cost.

## Bind each call

Index a shared definition once by identity. Give each occurrence its own arguments, local clock and iteration path. Bind names explicitly across scopes. Keep repeats compact and pass each carried result to the next iteration from an explicit seed.

Snapshot only declared data. Keep live readers separate. Even copying an object can invoke a getter or lose an observation. Treat an opaque callback as an ordered observation whose hidden dependencies prevent reuse.

## Validate before pruning

Check every branch for duplicate declarations, missing or mistyped references, incompatible frames and incomplete choices without running templates or reading live inputs. Report independent structural errors in source order with the offending path, value, reason and correction.

Reject recursive calls and dependency cycles before execution. Show the closed path from consumer through prerequisites back to itself and locate the closing edge. Reusing a completed definition is legal. Represent simultaneous physical constraints as one solve.

Check conditional dependencies within each alternative. Combining opposite orders from mutually exclusive branches can invent a cycle. Check newly discovered dependencies against active calls before using them.

## Propagate binding stages

Record each input as fixed at preparation, fixed within a segment or live at use. Propagate constants and availability through arithmetic and nested calls per output. A live observation affects only the outputs that depend on it.

Reject a live value feeding a fixed argument at the offending binding, even through a computed result. Pass the live reader explicitly if the consumer can defer the read.
