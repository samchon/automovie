---
name: verification
description: Checks installed trees, reinstalls and the installed launcher against independent evidence.
---

# Verification

Judge the files a production receives, not the scaffold sources. Rebuild the generated inputs first under [scaffold prompting](../../../../../.agents/skills/scaffold-prompting/SKILL.md).

## Installed trees

- Create a standalone production, a workspace root and a member placed inside that root. Resolve each tree's links and heading anchors with an independent port of the link checker and heading slugger a Markdown host uses, never with the generator's own path logic.
- Report unreachable pages and cycles with broken links in one result, so a dropped link and a new loop both fail.
- Search the installed text for unexpanded tokens, source notes and repository paths.
- Resolve every cited SDK name against the public declarations of every package. Rename an owner, a member and a nested member in the check and confirm each rename fails. CLI unit tests do not cover citations. A workspace E2E scenario does.

## Reinstalls

- Install twice. The second run rewrites only the installer's files and leaves every production file byte-identical.
- Edit a production file, drop a page from the sources and reinstall with force. The edit survives and the dropped page is removed.
- Rename a page in letter case only. Complete a workspace file whose catalogs are anchored, and one that is already complete.
- Refuse a nonempty target without force and confirm that nothing was written.

## Installed launcher

Launcher unit tests inject the resolver, so they cover routing, not installation. Only CI checks an installation. Read the [host job](../../../../../.agents/skills/development/testing/running.md#ci) at the candidate revision before claiming one works. It covers each layout differently:

- The source launcher creates a standalone production, which installs the packed packages, builds through its own host and runs the installed SDK cases.
- The packed launcher, installed without any SDK package, writes a workspace root and one member. CI never installs that workspace, so report its installation as unverified.
