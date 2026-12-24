# Installation

## What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`, its dependency versions, and every instruction a user added or changed.

The packages own every behavior a production needs, each as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` imports nothing from AutoMovie, and its commands apply what their own pages need through Vite's API. AutoMovie commands read a production's configuration the way its tool does, so a customization the tool accepts is never dropped.

Ship no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository, such as a release version, license, private catalog name or unused build policy.

## Keep what a user wrote

Never delete or overwrite what a user wrote. Record the digest of every instruction an installation writes. On the next one, replace or remove an instruction only while its text still matches the record. Keep a changed one and list it in the output. Never touch a file no installation recorded. Write any other path only when it is missing.

<!-- @reference Debian Policy Manual, section 10.7.3: local changes must be preserved during an upgrade, and obsolete files without local changes removed. dpkg(1), --force-confold: a modified file stays when the shipped version changed. -->

Ignore line endings when comparing, because Git can change them on checkout. Remove before writing, because a page renamed only in letter case would otherwise be deleted under its old name on a case-insensitive file system.

Refuse a nonempty target without the force flag before writing anything. After a write failure, stop with the written files in place. A workspace member's reinstall removes nothing.

## Members and the workspace file

Take a member's folder from the user, and list it in the workspace file only when no pattern there covers it. When a folder name yields no free package name, ask for one instead of inventing it.

Add only missing catalog entries and keep every other setting, also where an anchor shares a mapping. Complete the default catalog where the file keeps it, because pnpm refuses a file with both a top-level `catalog` and `catalogs.default`. Replace the file at the target of its links, and only while it still holds the text that was read.
