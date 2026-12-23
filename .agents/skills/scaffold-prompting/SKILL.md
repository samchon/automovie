---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Write shipped instructions under [prompting](../prompting/SKILL.md).

After changing the scaffold, a shared skill or `pnpm-workspace.yaml`, run `pnpm --filter automovie prepare`.

## Shared skills

Share only rules valid for every receiving project. Name tools, owners and records by role. A page whose closing note forbids editing its text keeps the tool and runtime names it uses. Leave project decisions and paths to the project's own instructions.

A page read outside its source repository works alone: a shared skill, a scaffold page, or a package's published `AGENTS.md` and `.agents/`. Keep every link on such a page inside the tree that ships with it. It may keep one brief restatement of a rule it cannot link to. Every other page except an entry file links to the rule's one owner instead of restating it.

Follow [installed guidance](../../../packages/cli/.agents/skills/guidance/SKILL.md). Ship a repository skill file or folder through an empty `$<name>` placeholder at the same path under the scaffold's `.agents/skills`.

## References

Put each section's sources on one `<!-- @reference ... -->` source note below its heading, with a blank line on either side. The installer removes the source note, so keep any limits and links the production needs in the instructions.
