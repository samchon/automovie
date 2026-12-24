---
name: guidance
description: Places production usage, package authoring and shared rules so an installed production can follow them without this repository.
---

# Installed guidance

A production has its installed packages and its scaffold, never this repository. Every instruction it receives must resolve there and agree with the installed declarations.

## Place each rule with its reader

| Rule | Owner | Reaches a production through |
| --- | --- | --- |
| How a production uses the installed SDK | Scaffold instructions | The installed `.agents/skills` |
| How to declare a primitive, template, model or environment | The declaration package's skills | That package's installed `AGENTS.md`, when the package ships its guide |
| A rule valid for every project | A root skill | A placeholder that copies it |
| How this repository builds and installs the scaffold | This package's skills | Nothing; it never ships |

Send a production agent to the declarations and package guides of its own installation, by role and installed path.

When a valid declaration fails, repair the failure at its owner under [compiler ownership](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). Never ship an instruction that works around the failure or lists the cases that pass.

## Closed installed trees

Every link in an installed tree resolves inside that tree, every page is reachable from `AGENTS.md`, and the [link direction](../../../../../.agents/skills/prompting/structure.md#link-direction) rules hold.

A shipped package guide links only into its own package's `.agents/skills`. A link to a root skill or another package resolves in the repository and breaks once installed.

## Public names and entries

Cite an SDK name only as a public `Owner.member` path outside internal folders, including in source notes the installer removes. Update every citation in the change that renames the name.

Check each shipped sample against [compiler ownership](../../../../../.agents/skills/project/SKILL.md#compiler-ownership): it declares the intended result through the installed SDK.

In a shipped sample, import only a package root or a subpath its published `exports` lists, never `src`, `lib` or internal paths. Declare each imported package as a production dependency.
