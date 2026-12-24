---
name: scaffold
description: Assembles installed production trees from scaffold sources, decides their dependencies and verifies them.
---

# Scaffold

## What a production owns

A production owns every scaffold file except `AGENTS.md` and `.agents/**`, its dependency versions, and every instruction a user added or changed.

The packages own every behavior a production needs, each as an exported function, plugin, preset or CLI command. A production's `vite.config.ts` imports nothing from AutoMovie, and its commands apply what their own pages need through Vite's API. AutoMovie commands read a production's configuration the way its tool does, so that no customization is dropped.

Ship no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository, such as a release version, license, private catalog name or unused build policy.

## Assemble

- Give the same bytes for one version and target on every machine. List files in UTF-16 code-unit order.
- Refuse two sources that claim one path, and fail the build on a placeholder that names no skill.
- Ship exactly the files Git tracks, so add a new file to Git before preparing the package.
- Name a shipped root ignore file `_gitignore`. The installer writes it as `.gitignore`.
- Ship no instructions or catalogs in a workspace member, which reads them from the workspace root.

## Choose dependencies

- Give every published SDK package, also a missing entry in an existing catalog, the range `^` followed by the installing CLI's version. A production must not mix SDK releases whose contracts differ.
- Take the range of a third-party package from the single repository catalog entry that names it, and fail the build when none or several distinct ranges do.
- Declare in the production starter everything its files and commands use, so that one install suffices.
- When a workspace takes SDK packages from local folders, fill a missing SDK entry with the sibling folder whose manifest carries that exact name, unless an override owns it. Decide which names are the SDK's by the published list, never by their spelling.

## Keep what a user wrote

Record the digest of every instruction an installation writes. On the next one, replace or remove an instruction only while its text still matches the record. Keep a changed one and list it in the output. Write any other path only when it is missing. A workspace member's reinstall removes nothing.

<!-- @reference Debian Policy Manual, section 10.7.3: local changes must be preserved during an upgrade, and obsolete files without local changes removed. dpkg(1), --force-confold: a modified file stays when the shipped version changed. -->

- Ignore line endings when comparing, because Git can change them on checkout.
- Remove before writing. A page renamed only in letter case would otherwise be deleted under its old name on a case-insensitive file system.
- Refuse a nonempty target without the force flag before writing anything. After a write failure, stop with the written files in place.

## Join a workspace

- Take a member's folder from the user, and list it in the workspace file only when no pattern there covers it. When a folder name yields no free package name, ask for one.
- Add only missing catalog entries and keep every other setting, also where an anchor shares a mapping. Complete the default catalog where the file keeps it, because pnpm refuses a file with both a top-level `catalog` and `catalogs.default`.
- Replace the file at the target of its links, and only while it still holds the text that was read.

## Verify

Rebuild the generated inputs, then judge the files a production receives, not the scaffold sources.

- Create a standalone production, a workspace root and a member. Resolve each tree's links and heading anchors with an independent port of a Markdown host's checker, never with the generator's own path logic.
- Search the installed text for unexpanded tokens, source notes and repository paths, and resolve every cited SDK name against the public declarations.
- Install twice and require identical files. Then reinstall over each kind of user change.

The [CI host job](../../../../../.github/workflows/e2e.yml) never installs the workspace layout, so report its installation as unverified.
