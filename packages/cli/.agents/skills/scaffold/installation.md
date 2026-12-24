# Installation

## What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`, its dependency versions, and every instruction a user added or changed.

The packages own every behavior a production needs, each as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` imports nothing from AutoMovie, and its commands apply what their own pages need through Vite's API. AutoMovie commands read a production's configuration the way its tool does, so a customization the tool accepts is never dropped.

Ship no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository, such as a release version, license, private catalog name or unused build policy.

## Partition by owner

Never delete or overwrite what a user wrote. Record the digest of every instruction an installation writes. On the next one, replace or remove an instruction only while its text still matches the record, as package managers treat configuration files. Keep a changed one and list it in the output. Never touch a file no installation recorded.

<!-- @reference Debian Policy Manual, section 10.7.3: local changes must be preserved during an upgrade, and obsolete files without local changes removed. dpkg(1), --force-confold: a modified file stays when the shipped version changed. -->

Write any other path only when it is missing.

Ignore line endings when comparing, because Git can change them on checkout. Remove before writing. On a case-insensitive file system, a page renamed only in letter case would otherwise be written and then deleted under its old name.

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
