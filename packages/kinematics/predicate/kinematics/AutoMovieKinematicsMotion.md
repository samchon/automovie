# src/kinematics/AutoMovieKinematicsMotion.ts#AutoMovieKinematicsMotion.install

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Installation reads no declaration, rig or scene. It exposes inspection from the public Physics entry and the effect and fluid operations of `internal/effect-runtime/presentation.ts`. Only later calls supply the placed shapes, zones, streams or domains. Their identities never select a binding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Each installation binds the inspection object under `audit` and copies the presentation functions into `physics` once. The returned function gives the same family on every call. No operation runs during binding, so no numerical constant, time step, tolerance or iteration limit decides its result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The closure retains only the frozen family and its frozen operation groups. `AutoMoviePhysicsInspection` is itself frozen. No session, prepared stream or sampling state is shared by the binding. A caller invokes each function directly and receives its own values and findings, including warnings beside a fluid sample beyond the step budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/kinematics/AutoMovieKinematicsMotion.test.ts` interleaves two installations over a two-cell channel along x and a five-cell channel along z with different cell lengths. Reading late, backward and late again preserves the step and the warning only on the exhausted channel. It also distinguishes displayed and proxy contact at the same depth and checks that replacing one caller's operations cannot redirect another request. Installation always supplies a family.

- satisfied: true
