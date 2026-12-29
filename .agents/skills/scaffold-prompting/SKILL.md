---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Write shipped instructions under [prompting](../prompting/SKILL.md) and [installed guidance](../../../packages/cli/.agents/skills/guidance/SKILL.md).

After changing the scaffold, a shared skill or `pnpm-workspace.yaml`, run `pnpm --filter automovie prepare`.

## Shared skills

Share only rules valid for every recipient. Leave project decisions and paths to local instructions.

Name tools, owners and records by role. Preserve tool and runtime names on pages whose closing note forbids edits.

Put rules common to this repository and productions only in root skills. Ship a page or folder via an empty `$<name>` placeholder at the same path in the scaffold's `.agents/skills`.

Keep links from shared skills and scaffold pages within the installed tree. Keep links from a published package's `AGENTS.md` and `.agents/` within that package's shipped tree.

## References

Put each section's sources in one `<!-- @reference ... -->` note below its heading between blank lines. The installer removes it. Keep required limits and links in the instructions.
