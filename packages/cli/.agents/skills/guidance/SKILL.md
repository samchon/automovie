---
name: guidance
description: Places production usage, package authoring and shared rules so an installed production can follow them without this repository.
---

# Installed guidance

A production has its installed packages and its scaffold, never this repository. Every instruction it receives must resolve there and agree with the installed declarations.

## Place each rule with its reader

| Rule | Owner |
| --- | --- |
| How a production uses the installed SDK | Scaffold instructions |
| How to declare a primitive, template, model or environment | The declaration package's skills, shipped with that package |
| A rule valid for every project | A root skill that the scaffold copies |
| How this repository builds and installs the scaffold | This package's skills, never shipped |

Ship general capability only. Finished content stays in productions.

Send a production agent to the declarations and package guides of its own installation, by role and installed path.

When a valid declaration fails, repair the failure in the package that owns it, in general form. Never ship an instruction that works around the failure or lists the cases that pass.

## Closed installed trees

Every link in an installed tree resolves inside that tree, every page is reachable from `AGENTS.md`, and the [link direction](../../../../../.agents/skills/prompting/structure.md#link-direction) rules hold.

A shipped package guide links only into its own package's `.agents/skills`. A link to a root skill or another package resolves in the repository and breaks once installed.

## Public names and entries

Cite an SDK name only as a public `Owner.member` path outside internal folders, including in source notes the installer removes. Update every citation in the change that renames the name.

In a shipped sample, declare the intended result through the installed SDK. Import only a package root or a subpath its published `exports` lists, and declare each imported package as a production dependency.
