---
name: scaffold
description: Assembles installed production trees from scaffold sources and decides their dependencies. Links the rules for installing them without disturbing production files.
---

# Scaffold

An installation is a function of the packaged scaffold sources, the installation kind, the admitted name, the package version and the target's existing files. Keep the clock, locale, path separator and installing machine out of it, so two installations of one version into the same target give the same bytes.

Write into a new or existing folder, or reinstall, under [Installation](installation.md).

## Generation

- Refuse two sources that claim one path. Letting a later layer win would hide the collision and ship whichever source loaded last.
- A workspace member reads instructions and catalogs from the workspace root, so it ships neither.
- A path token is spelled from the production root, so use one only in a file at the production root. Compute it from the member's own folder.
- Use the package name only where npm reads it, and admit it by npm's own rule. Write the folder's name, in its own script, where people read it.
- Rebuild the generated folder whole on each run, so an item no [placeholder](../../../../../.agents/skills/scaffold-prompting/SKILL.md#shared-skills) names any longer cannot ship. A placeholder that names no skill fails the build.
- Remove source notes from instruction Markdown only outside fenced code. A fence closes only on a marker of the same character that is at least as long, as in CommonMark.
- Ship exactly the files Git tracks, so a local tool's output never ships. Add a new file to Git before preparing the package.
- Name a shipped root ignore file `_gitignore`. The installer writes it as `.gitignore`.
- List files in UTF-16 code-unit order, never by locale collation.

## Dependencies

In a new installation, give every published SDK package one catalog whose ranges all equal `^` followed by the installing CLI's version, so a production cannot mix SDK releases whose contracts differ. Read the version when installing, not when building, and the packages from the repository's manifests.

Give a missing SDK entry in an existing catalog the installing version. Keep the starter READMEs' update steps in that order: raise the whole SDK catalog, install, then reinstall the scaffold.

Offer in the default catalog each third-party package a starter depends on or an SDK package takes as a peer. Give it the range of the single repository catalog entry that names it. Fail the build when no entry or several distinct ranges name it, rather than choose one. Copy the repository's build permissions only for packages the catalogs offer.

Declare in the production starter what its own files and the launcher import, the SDK packages films use, and the browser and tools the production commands run, so a new production works after one install.

When a workspace takes SDK packages from local folders, fill a missing SDK entry with the sibling folder whose manifest carries that exact package name, under the same protocol, unless an override owns the name. Otherwise use the catalog range. Decide which names are the SDK's by the published list, never by their spelling.
