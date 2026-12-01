---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Write shipped instructions under [prompting](../prompting/SKILL.md), and keep production-specific rules in the scaffold. Check what the installer ships under [scaffold distribution](../development/validation.md#scaffold-distribution).

## Shared skills

Follow the [shared skill rules](../prompting/structure.md#shared-skills). Ship a root skill file or folder through an empty `$<name>` placeholder at the same path under the scaffold's `.agents/skills`, instead of copying it. A standalone `## ${Continuing}` line inserts the `## Continuing` section of the root skill at the same path.

## References

Put section sources on one `<!-- @reference ... -->` line below the heading, with a blank line on either side. The installer removes the note, so keep any limits and links the production needs in the instructions.
