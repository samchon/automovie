# Install a scaffold

Validate arguments, names, folders and settings before writing. Reject a nonempty target unless the user passes `--force`. On rejection, identify the failing input and exit with failure.

Write only to the target and its workspace file. Report completed changes.

Record the digest of each instruction's shipped text, even when retaining a user's edits. Normalize line endings before hashing.

## Reinstall

Replace or remove an instruction only if its digest matches the previous installation's record.

Preserve user additions. Keep and list modified instructions, including those no longer shipped.

Remove obsolete, unchanged instructions before writing replacements, including case-only renames on case-insensitive file systems.

Never remove files when reinstalling a workspace member.

Apart from [workspace settings](workspace.md), write other project files only if missing.
