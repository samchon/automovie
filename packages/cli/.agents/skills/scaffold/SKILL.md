---
name: scaffold
description: Assembles installed production trees from scaffold sources, decides their dependencies and verifies them.
---

# Scaffold

Write into a new or existing folder, or reinstall, under [Installation](installation.md).

Two installations of one version into the same target give the same bytes. Keep the clock, locale, path separator and installing machine out of them, and list files in UTF-16 code-unit order.

- Refuse two sources that claim one path. A placeholder that names no skill fails the build.
- A workspace member reads instructions and catalogs from the workspace root, so it ships neither.
- Ship exactly the files Git tracks. Add a new file to Git before preparing the package.
- Name a shipped root ignore file `_gitignore`. The installer writes it as `.gitignore`.

## Dependencies

Give every published SDK package one catalog whose ranges all equal `^` followed by the installing CLI's version, so a production cannot mix SDK releases whose contracts differ. Give a missing SDK entry in an existing catalog the same version.

Take the range of a third-party package from the single repository catalog entry that names it, and fail the build when none or several distinct ranges do.

Declare in the production starter everything its files and commands use, so a new production works after one install.

When a workspace takes SDK packages from local folders, fill a missing SDK entry with the sibling folder whose manifest carries that exact package name, unless an override owns the name. Decide which names are the SDK's by the published list, never by their spelling.

## Verify

Judge the files a production receives, not the scaffold sources, and rebuild the generated inputs first.

- Create a standalone production, a workspace root and a member. Resolve each tree's links and heading anchors with an independent port of a Markdown host's checker, never with the generator's own path logic.
- Search the installed text for unexpanded tokens, source notes and repository paths, and resolve every cited SDK name against the public declarations.
- Install twice and require byte-identical files. Then reinstall over each kind of change and require what [Installation](installation.md) promises.

The [CI host job](../../../../../.github/workflows/e2e.yml) never installs the workspace layout, so report its installation as unverified.
