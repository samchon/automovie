# Install a scaffold

Validate arguments, names, folders and settings before writing. Reject a nonempty target unless the user passes `--force`. On rejection, identify the failing input and exit with failure.

Write only to the target and its workspace file. Report completed changes.

Record the digest of each instruction's shipped text, even when retaining a user's edits. Normalize line endings before hashing so a checkout cannot turn an unchanged page into a user edit.

## Reinstall

<!-- @reference Debian Policy Manual, section 10.7.3: local changes must be preserved during an upgrade, and obsolete files without local changes removed. dpkg(1), --force-confold: a modified file stays when the shipped version changed. -->

Replace or remove an instruction only if its digest matches the previous installation's record.

Preserve user additions. Keep and list modified instructions, including those no longer shipped.

Remove obsolete, unchanged instructions before writing replacements so case-only renames survive on case-insensitive file systems.

Never remove files when reinstalling a workspace member.

Apart from [workspace settings](workspace.md), write other project files only if missing.
