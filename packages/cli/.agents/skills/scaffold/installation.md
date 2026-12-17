# Installation

[Production ownership](../../../../../.agents/skills/project/SKILL.md#what-a-production-owns) decides what an installation may change. This page covers how the installer keeps that decision on disk.

## Partition by owner

Treat `AGENTS.md` and everything under `.agents/` as the installer's, and every other path as the production's once written. Replace the installer's set exactly: remove each file under `.agents/` this version does not ship, then write the shipped ones. Write any other path only when it is missing.

Remove before writing. On a case-insensitive file system, a page renamed only in letter case would otherwise be written and then deleted under its old name.

A workspace member ships no instructions, so its reinstall removes nothing.

## Preconditions before the first write

Refuse a nonempty target without the force flag before writing anything. A refusal that leaves files behind makes the next run see a nonempty folder of its own making.

A write failure after the first file stops the installation with the written files in place. List written, kept and removed files in code-unit order, so the report is identical on every host.

## Additive completion

Add only missing catalog entries to an existing workspace file and keep every other setting. Before editing a mapping that an anchor shares, give the edited path its own copy, so each alias keeps its old value. Complete the default catalog where the file keeps it, because pnpm refuses a file with both a top-level `catalog` and `catalogs.default`.

Return the original bytes when nothing is missing, so a repeated installation changes nothing.

## Atomic replacement

Resolve links first, so a linked workspace file is replaced at its target. Write the completed text beside the target and rename it over the target only while the target still holds the text that was read. Otherwise refuse and ask for a rerun; renaming would discard another writer's change. Delete the pending file on every path that does not rename it.
