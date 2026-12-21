---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Write shipped instructions under [prompting](../prompting/SKILL.md). Keep production-specific rules in the scaffold.

After changing the scaffold, a shared skill or `pnpm-workspace.yaml`, run `pnpm --filter automovie prepare` and check the shipped files, substitutions and Markdown links, untracked scaffold files included.

## Shared skills

Follow the [shared skill rules](../prompting/structure.md#shared-skills). Ship a repository skill file or folder through an empty `$<name>` placeholder at the same path under the scaffold's `.agents/skills`.

## References

Put each section's sources on one `<!-- @reference ... -->` source note below its heading, with a blank line on either side. The installer removes the source note, so keep any limits and links the production needs in the instructions.
