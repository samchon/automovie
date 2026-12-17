---
name: verification
description: Checks installed trees, reinstalls and the installed launcher against independent evidence.
---

# Verification

Judge the files a production receives, not the scaffold sources. Rebuild the generated inputs first; a check on a stale copy proves nothing about the change.

## Installed trees

- Create a standalone production, a workspace root and a member placed inside that root. Resolve each tree's links and heading anchors with an independent port of the link checker and heading slugger a Markdown host uses, never with the generator's own path logic.
- Report unreachable pages and cycles with broken links in one result, so a dropped link and a new loop both fail.
- Search the installed text for unexpanded tokens, source notes and repository paths.
- Resolve every cited SDK name against the public declarations of every package. Rename an owner, a member and a nested member in the check and confirm each rename fails.

## Reinstalls

- Install twice. The second run rewrites only the installer's files and leaves every production file byte-identical.
- Edit a production file, drop a page from the sources and reinstall with force. The edit survives and the dropped page is removed.
- Rename a page in letter case only. Complete a workspace file whose catalogs are anchored, and one that is already complete.
- Refuse a nonempty target without force and confirm that nothing was written.

## Installed launcher

Launcher unit tests inject the resolver, so they cover routing, not installation. Only CI installs the packed packages, scaffolds a production, resolves its host and runs the installed SDK cases. Read the [host job](../../../../../.agents/skills/development/testing/running.md#ci) at the candidate revision before claiming an installation works.
