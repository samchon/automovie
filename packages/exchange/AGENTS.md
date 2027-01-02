# Exchange

AutoMovie is an animator. Preserve authored timing and world poses across import and export. Sample attachments at the requested times without replaying earlier frames.

Use `@automovie/exchange` to convert media in memory and report losses. Leave files and URLs to callers. Follow [conversion boundaries](.agents/skills/conversion/boundaries.md) for calculation ownership.

At the package root, prefix reader namespaces with `AutoMovieIngest<Subject>`, name the writer namespace `AutoMovieExport` and name public data contracts `IAutoMovie<Subject>`.

Use only the [caller's mapping](.agents/skills/ingest/binding.md) to bind nodes to joints.

| Skill | Use when |
| --- | --- |
| [Conversion](.agents/skills/conversion/SKILL.md) | Build or change a reader or writer, assign calculations or diagnose a conversion |
| [Ingest](.agents/skills/ingest/SKILL.md) | Decode media, interpret source conventions or map audio time |
| [Export](.agents/skills/export/SKILL.md) | Write glTF, GLB or OpenTimelineIO cuts, convert clocks, report losses or qualify readers |
