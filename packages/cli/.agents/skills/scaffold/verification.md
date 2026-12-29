# Verify an installation

Rebuild the generated inputs. Create a standalone production, a workspace root and a member.

- Check each tree's links and heading anchors with an independent port of a Markdown host's checker. Never reuse the generator's path logic.
- Resolve script aliases in scaffold scripts and instructions. Check each production command and its own options against the host's [command table](../../../../host/src/internal/command/HOST_COMMANDS.ts).
- Resolve every cited SDK name against the public declarations.
- [Reinstall](installation.md#reinstall) an unchanged scaffold and require identical files. Then repeat with each kind of user change and check the preserved files and installation report.

## Report coverage

Check the [CI host job](../../../../../.github/workflows/e2e.yml) for dependency installation in each layout. Creating a workspace does not verify dependency installation. Report workspace installation as unverified until checked.

Count the shipped examples only as checks of opening poses and initial scheduling. Report later motion as unverified until a check covers the full duration.
