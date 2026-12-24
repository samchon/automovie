---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Write shipped instructions under [prompting](../prompting/SKILL.md) and [installed guidance](../../../packages/cli/.agents/skills/guidance/SKILL.md).

After changing the scaffold, a shared skill or `pnpm-workspace.yaml`, run `pnpm --filter automovie prepare`.

## Shared skills

Share only rules valid for every receiving project. Name tools, owners and records by role. A page whose closing note forbids editing its text keeps the tool and runtime names it uses. Leave project decisions and paths to the project's own instructions.

Write a rule that binds both this repository and productions on a root skill page, never on a scaffold page. Ship the page or its folder through an empty `$<name>` placeholder at the same path under the scaffold's `.agents/skills`.

A shared skill, a scaffold page and a package's published `AGENTS.md` and `.agents/` are read outside this repository. Keep every link on them inside the tree that ships with them.

## References

Put each section's sources on one `<!-- @reference ... -->` source note below its heading, with a blank line on either side. The installer removes the source note, so keep any limits and links the production needs in the instructions.
