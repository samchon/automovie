# Predicate statements

Evidence statements are separate documents under `predicate/` for the public functions of the configured claims. A statement proves, from the function's implementation and every helper it reaches, that the function meets each selected contract clause.

## Claims and contract clauses

Each package's `evidence.config.ts` selects source files under `root: "src"` and separate Markdown statement documents. Each reference is a Markdown file in that package's `.agents/skills/contracts/` directory with `symbol: "h2"` and `checklist: true`; every function of the claim answers every selected `h2` clause.

| Package | Claim | Source files under `src/` | Statement documents | Contract clauses |
| --- | --- | --- | --- | --- |
| motions | Motion primitives | `primitives/**/*.ts` without tests | `predicate/primitives/**/*.md` | `.agents/skills/contracts/primitives.md` |
| motions | Motion templates | `templates/**/*.ts` without tests | `predicate/templates/**/*.md` | `.agents/skills/contracts/templates.md` |
| archetypes | Archetype models | `models/**/*.ts` without tests | `predicate/models/**/*.md` | `.agents/skills/contracts/models.md` |
| archetypes | Environment layouts | `environments/**/*.ts` without tests | `predicate/environments/**/*.md` | `.agents/skills/contracts/environments.md` |

The obligations themselves live in the contract skill pages.

## A statement document

The H1 names one selected function using its package-root address as `pnpm exec evidence list` prints it. Beneath it, one `## @evidence <contract path>#<heading-slug>` section answers each selected contract `h2` clause in English prose.

```md
# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The function declares only the foot contact outcome; the Motion compiler computes the pose and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its call path reaches no renamed or moved calculation and only genuine Motion compiler paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK foot-plant test verifies the compiled contact pose, option effects and impossible-input refusals.
```

## Commands

Run individual Evidence commands inside either package with `pnpm exec evidence`.

| Command | Purpose |
| --- | --- |
| `pnpm exec evidence list` | Every enrolled function with its addresses |
| `pnpm exec evidence inspect '<address>'` | One function and its statements |
| `pnpm exec evidence check --only <file or address>` | The checker's report for one file or function |

Until the first document exists, the checker reports `evidence-files-empty` and the analysis is incomplete.
