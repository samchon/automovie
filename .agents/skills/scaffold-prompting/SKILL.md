---
name: scaffold-prompting
description: Guides writing instructions shipped to productions.
---

# Scaffold prompting

Follow [prompting](../prompting/SKILL.md) and [choose the owner](../../../packages/cli/.agents/skills/guidance/placement.md) before editing. Write for a production with only its installed packages and instructions. Follow the [installation checks](../../../packages/cli/.agents/skills/scaffold/verification.md) during verification.

## Shared skills

Share only rules valid for every recipient. Leave project decisions and paths to local instructions.

Name tools, owners and records by role. Retain the exact runtime and tool names when the procedure depends on them.

Author shared pages in the repository's root skills. Under `packages/cli/scaffold/instructions/.agents/skills/`, use an empty `$<name>` file in the corresponding parent folder to select a page or an entire folder. When moving a shared page, update its selector and all incoming links in both trees. Keep a single source per installed path.

## References

State required limits directly under the [skill writing rules](../prompting/instructions.md#what-belongs-in-a-skill). Link to each rule where the reader needs it. Use [installed paths and public names](../../../packages/cli/.agents/skills/guidance/references.md). Never cite a skill as implementation evidence.
