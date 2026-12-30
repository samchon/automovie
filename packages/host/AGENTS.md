# Host

Use `@automovie/host` to define production commands, manage processes and publish artifacts. Leave host resolution and argument forwarding to the CLI. Leave calculations and verdicts to the SDK and deliver results and findings unchanged, even for unapproved films.

Keep the [command definition](.agents/skills/commands/define.md), help and production callers consistent. Route defects in dispatch to the launcher and defects in calculations to the owning SDK package.

| Skill | Use when |
| --- | --- |
| [Commands](.agents/skills/commands/SKILL.md) | Change the executable, define, run or verify commands, publish files or manage processes and interrupts |
| [Reuse](.agents/skills/reuse/SKILL.md) | Identify inputs for reuse, share runs, store or restore results, resume a run, transfer frames or hash media |
