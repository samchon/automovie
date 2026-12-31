# Verify an installation

During verification after scaffold, shared skill or `pnpm-workspace.yaml` changes, rebuild the generated inputs with `pnpm --filter automovie prepare`. Create a standalone production, a workspace root and a member.

- Check each installed tree for missing or duplicate targets, unreachable pages, link cycles and unresolved links or heading anchors. Use an independent port of a Markdown host's checker. Never reuse the generator's path logic.
- Confirm the workspace root supplies shared instructions to members. Verify each declaration package's guidance separately from its own published entry.
- Resolve script aliases in scaffold scripts and instructions. Check each production command and its own options against the host's [command table](../../../../host/src/internal/command/HOST_COMMANDS.ts).
- Resolve every SDK name against the public declarations.
- [Reinstall](installation.md#reinstall) an unchanged scaffold and require identical files. Then repeat with each kind of user change and check the preserved files and installation report.

## Report coverage

Check the [CI host job](../../../../../.github/workflows/e2e.yml) for dependency installation in each layout. Report workspace installation as unverified until checked separately from workspace creation.

Count the shipped examples only as checks of opening poses and initial scheduling. Report later motion as unverified until a check covers the full duration.
