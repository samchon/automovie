# Motions package

`@automovie/motions` owns every action law and what runs it, for people and for animals, vehicles, fixtures and props: the chain, the grammar, law records, the performance, the audit and capture, and the authoring layer under `src/authoring/`. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Universal primitives and machinery kernels | `engine` |
| `IAutoMovieMotion*` and entity contracts, with authoring props | `interface` |
| The body a law plans for | `human` |
| Entity geometry and data tables, such as species gaits | `archetypes` |
| Drawing a pose | `render` |

A law reads an object through its `interface` contracts, never by importing `archetypes`.

## Non-human laws

Legged gaits, vehicle rides, fixtures and props are moving here from `archetypes` in campaign #4329, as `AutoMovieMotionLegged`, `AutoMovieMotionVehicle`, `AutoMovieMotionFixture` and `AutoMovieMotionProp` under `src/legged/` and `src/entity/`. The car, the bicycle and the motorcycle already ride on `AutoMovieMotionVehicle`; the wheelchair, the boat, the escalator, the swing and the quadruped ride still live in `archetypes`. A non-human law follows the same rule as a human one: it composes `engine` kernels and authoring owners over `interface` data and computes nothing itself.

## Target structure: a law is a declaration

The [migration](#migration-in-flight) section says which parts exist today. A law is an `IAutoMovieMotionHumanAuthoring.ILaw`: its name, cut table and `plan(context)`, which returns the act `{ phases, base, parts }`. Every part comes from a command of a public owner `AutoMovieMotionHuman<Mechanism>` in `src/authoring/`, called as `command(context, props)`. The law states parameters and composes commands; it computes nothing itself.

A law never contains the local code on the left. It calls the owner on the right.

| Local code a law must not contain | Owner |
| --- | --- |
| FK reads: `forwardKinematics`, `resolveHumanPosture`, `poseBones(` | `Frame` |
| `minimumJerk*(`, `smoothstep`, local `ease`, hand-written shares | `Phases` |
| Grip sockets, hand-to-object offsets, `HumanGrip` | `Grip`, `Custody` |
| Local trunk owners: `HumanTrunk*`, `AutoMovieMotionHumanLean` | `Trunk` |
| Clearance, duck, catch and intercept code | `Clearance`, `Duck`, `Intercept` |
| Foot plants, heel lifts and step counts | `Foot`, `Step` |
| A "provisional" or other hard-coded value | `Defaults` |

Owner names abbreviate `AutoMovieMotionHuman<Owner>`. A law reads every value it does not take as a parameter from `AutoMovieMotionHumanDefaults.value`, and overrides an entry only with a citation through `Defaults.override`.

When a law needs a mechanism no owner provides, add it to the owner, or create the owner, in `src/authoring/` with its solver in `compose/` or `posture/`. Never write it inside a family folder, even temporarily. A missing axis or operator of the grammar follows [choosing the form](../../.agents/skills/motion/SKILL.md#choosing-the-form).

## Layout

- `src/authoring/`: one public owner per mechanism, routed by its `index.ts`.
- `src/compose/`, `src/posture/`: the private solver layer behind the owners.
- Family folders, such as `everyday/` or `handling/`: law files only.
- A family imports `authoring/`, never another family's `internal/`.
- A law file stays under 300 lines.

## Migration in flight

Campaign #4329 is building this layer, so the tree is partway there. `src/authoring/index.ts` lists the owners published so far, starting with `AutoMovieMotionHumanAuthoring` (`law`, `act`); a file in the folder that it does not route is still in progress. `src/index.ts` exports `authoring/`, and a member whose owner has not landed yet throws an error naming itself. Read `src/authoring/index.ts` before writing a law.

Most family laws still hold the local code above. Migrate one mechanism at a time across a folder, replacing every local copy with the owner. Do not add a law in the old style while its owners are missing; build the owner first.

Ratchet tests are being added that count each pattern in the table, cross-family imports and law files over 300 lines, per folder, against a baseline file. A count may only fall. Lower the baseline when a migration removes code; never raise it.

## Studies

The motion families' issues and studies are under #3201, and the grammar and composed families under #3354.

## Checks

Owner tests live in `test/src/features/motions/authoring/` as `test_motions_authoring_<owner>_<property>.ts`. Each owner's tests pin closed-form identities, mirror and body-scaling relations over `motionHumanBody`'s sweep, sample-order determinism and one case per documented refusal. Put new coverage there rather than in per-law tests. Run them with `pnpm test:esbuild --include test_motions_authoring` under [validation](../../.agents/skills/development/validation.md).

[Laws](../../.agents/skills/motion/laws/SKILL.md) own how an action is designed and verified, and the [motion skill](../../.agents/skills/motion/SKILL.md#checks-and-capture) owns when to capture. Capture with `pnpm node:capture` from `packages/motions` only when the user asks to see an action.
