# Verification

Judge the files a production receives, not the scaffold sources, and rebuild the generated inputs first.

- Create a standalone production, a workspace root and a member. Resolve each tree's links and heading anchors with an independent port of a Markdown host's checker, never with the generator's own path logic.
- Search the installed text for unexpanded tokens, source notes and repository paths, and resolve every cited SDK name against the public declarations.
- Install twice and require byte-identical files. Then reinstall over each kind of change and require what [Installation](installation.md) promises.

The [CI host job](../../../../../.github/workflows/e2e.yml) never installs the workspace layout, so report its installation as unverified.
