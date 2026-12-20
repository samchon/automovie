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

Send a production agent to the declarations and package guides of its own installation, by role and installed path. Never restate a signature the declarations carry; the copy goes stale at the next release.

Check examples against [compiler ownership](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). Show how to express the intended result with the installed SDK. Keep simple arithmetic on authored parameters readable. A missing compiler operation is a capability gap, never a reason to ship a local solver or a wrapper around one.

Keep a shared root skill free of repository paths and decisions. A placeholder copies it verbatim, so a repository-only rule in it misleads every production. Put production-specific practice in the scaffold instead. Write shipped text under [scaffold prompting](../../../../../.agents/skills/scaffold-prompting/SKILL.md).

## Closed installed trees

Every link in an installed tree resolves inside that tree, every page is reachable from `AGENTS.md`, and no chain of links returns to a page already on it.

- A scaffold page links only to scaffold pages and copied skills.
- A shipped package guide links only into its own package's `.agents/skills`. A link to a root skill or another package resolves in the repository and breaks once installed.
- A workspace member reaches the root's skills through its relative skills path, so it can be checked only inside a workspace.

## Public names and entries

Cite an SDK name only as a public `Owner.member` path outside internal folders, including in source notes the installer removes. The CLI has no SDK runtime dependency, so a package rename breaks a citation without failing any CLI build. Update every citation in the change that renames the name.

In a shipped sample, import only a package root or a subpath its published `exports` lists, never `src`, `lib` or internal paths. Declare each imported package as a production dependency through the SDK catalog. A sample that resolves only through this repository's workspace fails in the production.
