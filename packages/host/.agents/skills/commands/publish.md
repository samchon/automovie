# Publish output

Reserve shared output with a ticket naming the owning process. Reclaim a ticket only after its owner exits. Release it after the last output change.

## Install files

Apply these checks to every publication, including whole directories.

1. Reject file and directory name collisions after NFC normalization and case folding.
2. Refuse linked parents and destinations. Record the parent's identity and each destination's state, including absence, before staging.
3. Stage each file or directory under a private name beside its destination.
4. Immediately before installation, verify that the parent is still the same unlinked directory.
5. Refuse any destination that became linked, changed, appeared or disappeared.
6. Check for cancellation before the first move that affects a destination.
7. Once installation starts, finish it even if a signal arrives.

Install each replacement with one rename. If a report accompanies the output, install it last.

When a file requires an unused name, create it atomically from the staged file without overwriting a concurrent writer's entry.

## Recover from failure

Keep the previous output until installation succeeds. If installation fails, undo each completed move. Preserve and identify any original that could not be restored.

Leave a committed delivery in place even if cleanup fails.
