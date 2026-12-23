# Installation

[Production ownership](../../../../../.agents/skills/project/SKILL.md#what-a-production-owns) decides what an installation may change.

## Partition by owner

Replace `AGENTS.md` and `.agents/` exactly: remove each file under `.agents/` this version does not ship, then write the shipped ones. Write any other path only when it is missing.

Remove before writing. On a case-insensitive file system, a page renamed only in letter case would otherwise be written and then deleted under its old name.

A workspace member's reinstall removes nothing.

## Refusal, failure and report

Refuse a nonempty target without the force flag before writing anything. A refusal that leaves files behind makes the next run see a nonempty folder of its own making.

A write failure after the first file stops the installation with the written files in place. List written, kept and removed files in code-unit order.

## Members

Take a member's folder from the user. List it in the workspace file only when no pattern there covers it, and read no folder name as a choice about the film.

Derive a package name that no other member holds. When a folder name yields none, ask for one instead of inventing it.

## Additive completion

Add only missing catalog entries to an existing workspace file and keep every other setting. Before editing a mapping that an anchor shares, give the edited path its own copy, so each alias keeps its old value. Complete the default catalog where the file keeps it, because pnpm refuses a file with both a top-level `catalog` and `catalogs.default`.

Return the original bytes when nothing is missing, so a repeated installation changes nothing.

## Atomic replacement

Resolve links first, so a linked workspace file is replaced at its target. Write the completed text beside the target. Rename it over the target only while the target still holds the text that was read. Keep a target that already holds the completed text. Otherwise refuse and ask for a rerun; renaming would discard another writer's change. Delete the pending file on every path that does not rename it.
