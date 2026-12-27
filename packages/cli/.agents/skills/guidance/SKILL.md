---
name: guidance
description: Assigns rules to guides that installed productions can use without this repository.
---

# Installed guidance

A production has its installed packages and its scaffold, never this repository.

| Rule | Owner |
| --- | --- |
| How a production uses the installed SDK | Scaffold instructions |
| How to declare a primitive, template, model or environment | The declaration package's skills, shipped with that package |
| A rule valid for every project | A root skill that the scaffold copies |
| How this repository builds and installs the scaffold | This package's skills, never shipped |

- Resolve every link inside the installed tree and keep every page reachable from `AGENTS.md`. A shipped package guide links only into its own package's `.agents/skills`.
- Cite an SDK name only as a public `Owner.member` path, and update every citation in the change that renames it.
- In shipped samples, import only package roots or subpaths listed in the published `exports`.
