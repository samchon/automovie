# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a blow of an end against a target, such as a fist, a hoof or a tail. The author gives the end, the target, the held directions, the speed along an axis, the windup, the three durations, what may meet under which law, and the stance. The compiler finds the stroke and resolves the impact.

`times` names `turn`, `contact` and `end`, each counted from the one before. A windup by place is a frame goal at `turn`, stated from the target as it is at `contact` through a public `held` frame. A windup by joints is a set of `base` keys with an authored lead before `contact`. The hit is a frame goal at `contact`.

The speed is a public measure: the rate of the distance from the target along the authored direction, with equal bounds. A direction that is mirrored on the target is stated by `align.reflect`. The helper does not predict where a moving target will be and does not solve a speed. The meeting starts at `begin` and stays open, so a blow that is called off can still touch.

`Striking` reaches it through `delivered`. The Human stance with a step and the horse kick have no result.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a blow with something held, such as a bat, a hammer or a sword. It states everything that `strike` states, and one more relation for each grip from `begin` until `holds`. The end that hits may lie on the held thing, which moves with the hands because of these relations.

`holds` is a moment of the author, or null for a grip that never opens. If several grips refer to a deferred moment, `sharedMoment` names it so that they open together. The grips stand outside the part that `until` can cut, so a blow that is called off does not drop the thing.

The function shares `times`, `standing` and `blow` with `strike` and adds no speed or path for the thing. `Striking` calls it through `delivered` when its author gives a grip.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`launch` emits moments `begin`, `turn`, `release` and finite `end` plus `arrival` when `leaves.type === "place"`. Each grip is a public `joined` relation from `begin` to `release`; windup is either public `wound` joint keys or one `placed` frame goal from the held release frame; release is placed at `release`; `leaving` or `reached` states the authored velocity or required target arrival. Stance is emitted through `borne` and `posed` from authored fields. No gravity, mass, ballistic formula or balance is computed; the authored departure and target cues pass unchanged. The compiler reads the group through `readStaging` and Kinematics resolves goals and contacts in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`send` selects the authored `leaves` variant directly: `"speed"` emits one `leaving` statement with authored velocity at `begin` and `end` at `begin`; `"place"` emits one required target arrival with `end` at authored `arrives`. No grip, path guess, gravity or mass rule is added. The compiler reads the group through `readStaging` and Kinematics resolves the statement in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`outcomes` emits one `instant` `met` whose `event.any` covers each authored touch condition and `latest`, then one public `choice` at `met` listing authored cases in order and `otherwise`. Each case's statements are copied at the authored location and `end` refers to `outcome/end`. No outcome is selected, sampled or simulated locally; selection follows the declared choice contract. The compiler reads the group through `readStaging` and Kinematics evaluates touch conditions in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

