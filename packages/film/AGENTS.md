# Film

`@automovie/film` owns what the audience sees and hears across the edit: frame clocks, edit layout, take admission, delivery plans, cameras, visibility, attention, lighting, exposure, build-up, sound mix, broadcast loudness targets and lip-sync.

- Frame, light, cut and sound every subject from declarations and compiled motion, never by joint name or action-specific rules.
- Keep exact rational clocks. [Verify](.agents/skills/composition/SKILL.md#verify) take reuse across edits and filter sharing within a mix.
- Import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, add no pass-through facade over `@automovie/geometry`, and never import `node:` or `three` in shipped source.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, target boundaries or cost strategy | [Mission](.agents/skills/mission/SKILL.md) |
| Frame an action, cut a shot, place sound, plan delivery or verify film decisions and counts | [Film composition](.agents/skills/composition/SKILL.md) |
