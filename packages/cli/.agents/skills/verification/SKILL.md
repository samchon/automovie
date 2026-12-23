---
name: verification
description: Checks installed trees, reinstalls and the installed launcher against independent evidence.
---

# Verification

Judge the files a production receives, not the scaffold sources. Rebuild the generated inputs first under [scaffold prompting](../../../../../.agents/skills/scaffold-prompting/SKILL.md).

## Installed trees

- Create a standalone production, a workspace root and a member placed inside that root. Resolve each tree's links and heading anchors with an independent port of the link checker and heading slugger a Markdown host uses, never with the generator's own path logic.
- Report broken links, unreachable pages and cycles in one result.
- Search the installed text for unexpanded tokens, source notes and repository paths.
- Resolve every cited SDK name against the public declarations of every package. Rename an owner, a member and a nested member in the check and confirm each rename fails. CLI unit tests do not cover citations. A workspace E2E scenario does.

## Reinstalls

Reinstall with force in every case but the last.

- Install twice without an edit between. The second run writes only to `AGENTS.md` and `.agents/`, and every file is byte-identical.
- Change a page in the sources and drop another. The installed copy of the first is updated and that of the second is removed.
- Edit a production file. The edit survives.
- Add a skill of the user's own. It stays and no list names it.
- Edit an installed page that the new version still ships, and one that it drops. Both keep the edit, and the output lists each under its own heading.
- Rename a page in letter case only. The page exists under its new name.
- Complete a workspace file whose catalogs are anchored. Every other alias keeps its old value.
- Complete a workspace file that is already complete. Its bytes are unchanged.
- Refuse a nonempty target without force and confirm that nothing was written.

## Installed launcher

Launcher unit tests cover routing, not installation. Only CI checks an installation. Read the [host job](../../../../../.agents/skills/development/testing/running.md#ci) before reporting an installation as verified. It covers each layout differently:

- The source launcher creates a standalone production, which installs the packed packages, builds through its own host and runs the installed SDK cases.
- The packed launcher, installed without any SDK package, writes a workspace root and one member. CI never installs that workspace, so report its installation as unverified.
