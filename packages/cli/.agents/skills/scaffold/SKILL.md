---
name: scaffold
description: Assembles installed production trees from scaffold sources, decides their dependencies and verifies them.
---

# Scaffold

Edit `scaffold/`, never `generated/`. Ship only what serves every production. Repair failures at their owner. Never ship an instruction, setting or helper that works around a failure or lists passing cases.

Check every production command and option in scaffold scripts and instructions against the host's [command table](../../../../host/src/internal/command/HOST_COMMANDS.ts).

## What a production owns

A production owns its dependency versions and every scaffold file except `AGENTS.md` and `.agents/**`. It also owns every instruction a user added or changed.

Provide each behavior through an exported package function, plugin, preset or CLI command. Keep AutoMovie imports out of a production's `vite.config.ts`. Commands apply page requirements through Vite's API and read configuration as the production's tool does, preserving customizations.

Ship no machinery, tests of AutoMovie's own code or unused fixtures. Nothing in a production reveals this repository, such as a release version, license, private catalog name or unused build policy.

## Assemble

- Give the same bytes for one version and target on every machine.
- Ship exactly the files Git tracks, so add a new file to Git before preparing the package.
- Name a shipped root ignore file `_gitignore`. The installer writes it as `.gitignore`.

## Choose dependencies

- Use `^` followed by the installing CLI's version for every published SDK package, including missing entries in an existing catalog unless a workspace links local sibling packages. Never mix SDK releases with different contracts.
- Declare in the production starter everything its files and commands use, so that one install suffices.
- Decide which names are the SDK's by the published list, never by their spelling.

## Keep what a user wrote

Record the digest of each installed instruction. On reinstall, replace or remove only instructions that still match. Keep and list modified instructions. Write other files only if missing. Never remove files when reinstalling a workspace member.

<!-- @reference Debian Policy Manual, section 10.7.3: local changes must be preserved during an upgrade, and obsolete files without local changes removed. dpkg(1), --force-confold: a modified file stays when the shipped version changed. -->

- Ignore line endings when comparing, because Git can change them on checkout.
- Remove before writing. A page renamed only in letter case would otherwise be deleted under its old name on a case-insensitive file system.

## Join a workspace

- Take a member's folder from the user, and list it in the workspace file only when no pattern there covers it.
- Add only missing catalog entries. Preserve other settings even when an anchor shares a mapping. Extend the default catalog in place. pnpm rejects a file with both a top-level `catalog` and `catalogs.default`.
- When an existing `catalogs.automovie` or `overrides` entry for an SDK package uses a `link:`, `file:` or `workspace:` folder specifier, fill missing non-overridden SDK catalog entries with sibling packages beside that folder using the same protocol.

## Verify

Rebuild the generated inputs, then verify the installed files.

- Create a standalone production, a workspace root and a member. Check each tree's links and heading anchors with an independent port of a Markdown host's checker. Never reuse the generator's path logic.
- Resolve every cited SDK name against the public declarations.
- Install twice and require identical files. Then reinstall over each kind of user change.
- Shipped example suites check only opening-pose staging and initial scheduling; report example motion past the opening pose as unverified until a full-horizon check runs.

The [CI host job](../../../../../.github/workflows/e2e.yml) never installs the workspace layout, so report its installation as unverified.
