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

Install twice without an edit between, and require byte-identical files. Then reinstall over each kind of change and require what [Installation](../scaffold/installation.md) promises: a page changed, dropped or renamed only in letter case in the sources, a page the user added or edited, a production file the user edited, and a workspace file that is anchored or already complete.

## Installed launcher

Launcher unit tests cover routing, not installation. Verify an installation in the [CI host job](../../../../../.github/workflows/e2e.yml). That job never installs the workspace layout, so report its installation as unverified.
