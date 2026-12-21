---
name: scaffold
description: Assembles installed production trees from scaffold sources and installs them without disturbing production files.
---

# Scaffold

An installation is a function of the packaged scaffold sources, the installation kind, the admitted name, the package version and the target's existing files. Keep the clock, locale, path separator and installing machine out of it, so two installations of one version into the same target give the same bytes.

| Task | Read |
| --- | --- |
| Turn sources into the files of one installation | [Generation](generation.md) |
| Write into a new or existing folder, or reinstall | [Installation](installation.md) |
| Resolve dependency ranges and build policy | [Dependencies](dependencies.md) |
