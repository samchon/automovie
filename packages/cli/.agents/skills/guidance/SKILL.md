---
name: guidance
description: Places production usage, package authoring and shared rules so an installed production can follow them without this repository.
---

# Installed guidance

A production has its installed packages and its scaffold, never this repository.

| Rule | Owner |
| --- | --- |
| How a production uses the installed SDK | Scaffold instructions |
| How to declare a primitive, template, model or environment | The declaration package's skills, shipped with that package |
| A rule valid for every project | A root skill that the scaffold copies |
| How this repository builds and installs the scaffold | This package's skills, never shipped |

- When a valid declaration fails, repair the package that owns the failure. Never ship an instruction that works around it or lists the cases that pass.
- Resolve every link of an installed tree inside that tree, and reach every page from `AGENTS.md`. A shipped package guide links only into its own package's `.agents/skills`.
- Cite an SDK name only as a public `Owner.member` path, and update every citation in the change that renames it.
- Import in a shipped sample only a package root or a subpath its published `exports` lists.
