# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`jump` builds one public `AutoMovieMotionPassage.course` with authored beats `still`, optional step beats (`loads`, `passes`, `plants`), `low`, `takeoff`, `air`, `land`, `absorbed`, `stood` and finite `end`. Durations, positions, offsets, bends, contacts through `footing`/`footRaised`, optional `turns` and `kicks` pass to public declaration fields. `air` is the public `between` of `takeoff`/`land` at share 0.5 and carries the authored `apex` hip height (with the declared `DEFAULT_APEX` fallback when omitted) and authored `airBends` independently of `flight` duration; `landingShare` is a public `between` member weight for hip centering named by `sharedNumber`. No gravity, mass, weight, ballistic solve or balance is computed. The compiler reads the course through `readStaging` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

