# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`steps` emits one public cycle named `pass` from the authored ends, phases, period, count, shift, `loads`, beside contacts, `carrier`, optional `rests` and `arrives`, and names `end` at `way/pass/end`. Contacts become public `joined` relations with `facing` sites; `shareOf` turns authored shares into `between` references on the pass; a hanging end uses `edge(..., "end", -1)` and never searches; `sharedMoment` and `clockNumber` name deferred offsets once. The optional legacy `balanced` field is ignored and no support/balance measure is emitted. The compiler reads the cycle through `readStaging` and Kinematics evaluates it in `packages/kinematics/src/internal/staging-reading/readSources.ts` and `packages/kinematics/src/internal/leg-solving/playSteps.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`repeat` emits one public cycle `pass` from the authored parts, period, count and `numbered`; `taken` maps each part's positions, contacts, ends and joints through `shareOf`, `sharedNumber`, `settled`, `wished`, `valued` and `swung` with authored shares, totals, overlap and period unchanged. Zero shares keep invalid totals for compiler reporting; only authored contact ends may cross the cycle border through `sharedMoment` permission, never computed passes. `numbered` adds alias instants naming positions with `pass` and no motion. The former balance spans are not emitted and the optional legacy `balanced` input is ignored. The compiler reads the cycle in `readStaging`; Kinematics lowers it through `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`jump` emits one group with moments `begin`, `low`, `leave`, `land`, `air` as a public `between` of `leave`/`land` at the authored `air.share` and finite `end`. Authored `leaves` contacts last to `leave`; `lands` contacts begin at `land` with approach from `leave`; optional `turns` become a frame goal at `land` through `turned`; `stood` emits the low and airborne poses with authored values unchanged. No height, speed, trajectory, weight or gravity rule is evaluated; the airborne pose/share and durations are authored cues. The compiler reads the course through `readStaging` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`course` emits authored beats as named moments through `comes`, `after` and `sharedMoment` with authored bounds, contacts as public `joined` relations through `spanned`, poses through `based`, `posed`, `valued` and `turned`, and beat `ends` through `wished`. `sets` and `rootSets` become approach origins with `omitAtArrival`; no balance spans are emitted and the optional legacy `balanced` list is ignored. Names, durations, poses, contacts and targets pass unchanged and `end` names the last beat. The compiler reads the course through `readStaging` and Kinematics resolves clocks, contacts and goals in `packages/kinematics/src/internal/staging-reading/readSources.ts` and `playSteps.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`turn` emits moments `begin`, `arrival` from the authored `arrives` and `end` at `arrival`; each authored pivot becomes one public `joined` relation from `begin` to `end` with `facing` the second site, inserting an open `turnY` before the authored `hold` only where absent; `faces` becomes one `settled` frame goal at `arrival` with approach from `begin` merged with authored `approach`. The optional legacy `balanced` field is ignored and no support measure is emitted; joint sharing remains to the compiler. The compiler reads the group through `readStaging` and Kinematics resolves pivots and goals in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ride` calls `supported(PASSAGE, "seat", seats, given, carrier)` in `src/internal/statement/supported.ts`; each authored seat becomes one public `joined` relation from `contact` to `end` with `facing`, optional `carrier` becomes one public `carried` path, and the authored `pose` is emitted through `stood` with its interval through `leading`. `arrives`, `lasts`, `carrier` and `pose` pass unchanged; the legacy `balanced` field is ignored and no support/balance measure is emitted. The compiler reads the group through `readStaging` and Kinematics resolves relations and carrier path through `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

