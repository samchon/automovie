# Exchange

Use `@automovie/exchange` to convert media in memory and report losses. Leave files and URLs to callers. Follow [conversion boundaries](.agents/skills/conversion/boundaries.md) for calculation ownership.

At the package root, use the `AutoMovieIngest` prefix with a subject name for reader namespaces and `AutoMovieExport` for the writer namespace. Name public data contracts with `IAutoMovie` and the subject, as in `IAutoMovieJointMapping`.

Use only the [caller's mapping](.agents/skills/ingest/binding.md) to bind nodes to joints.

| Skill | Use when |
| --- | --- |
| [Conversion](.agents/skills/conversion/SKILL.md) | Build or change a reader or writer, assign calculations or diagnose a conversion |
| [Ingest](.agents/skills/ingest/SKILL.md) | Decode media, interpret source conventions or map audio time |
| [Export](.agents/skills/export/SKILL.md) | Write glTF, GLB or OpenTimelineIO cuts, convert clocks, report losses or qualify readers |
