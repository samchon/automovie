# Predicate statements

Every public function of the configured claims owes truthful Evidence statements in separate documents under `predicate/`. A statement proves, from the function's implementation and every helper it reaches, that the function computes nothing itself and hides no calculation moved into a compiler or internal folder.

## Claims and contract clauses

Each package's `evidence.config.ts` selects source files under `root: "src"` and separate Markdown statement documents. Each reference is a Markdown file in that package's `.agents/skills/contracts/` directory with `symbol: "h2"` and `checklist: true`; every function of the claim answers every selected `h2` clause.

| Package | Claim | Source files under `src/` | Statement documents | Contract clauses |
| --- | --- | --- | --- | --- |
| motions | Motion primitives | `primitives/**/*.ts` without tests | `predicate/primitives/**/*.md` | `.agents/skills/contracts/primitives.md` |
| motions | Motion templates | `templates/**/*.ts` without tests | `predicate/templates/**/*.md` | `.agents/skills/contracts/templates.md` |
| archetypes | Archetype models | `models/**/*.ts` without tests | `predicate/models/**/*.md` | `.agents/skills/contracts/models.md` |
| archetypes | Environment layouts | `environments/**/*.ts` without tests | `predicate/environments/**/*.md` | `.agents/skills/contracts/environments.md` |

The obligations themselves live in the contract skill pages. The primitives and templates pages require, beyond their kind-specific declaration rules, that no helper on the call path is an old calculation renamed, rearranged or moved into a compiler or internal folder.

## A statement document

The H1 names one selected function using its package-root address as `pnpm exec evidence list` prints it. Beneath it, one `## @evidence <contract path>#<heading-slug>` section answers each selected contract `h2` clause in English prose. Cite nothing outside the claim's selected contract clauses.

```md
# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The function declares only the foot contact outcome; the Motion compiler computes the pose and contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its call path reaches no renamed or moved calculation and only genuine Motion compiler paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK foot-plant test verifies the compiled contact pose, option effects and impossible-input refusals.
```

Write each answer from the function's own implementation. Copy no text from another statement, and generate none. Write no statement or tag in source code, and no `@evidenceExclude`. When you delete or rename a function, delete or move its document in the same change. Reproduce and truthfully satisfy the contract before writing its statement.

## Commands

Run `pnpm predicate` from the repository root. Run individual Evidence commands inside either package with `pnpm exec evidence`.

| Command | Purpose |
| --- | --- |
| `pnpm predicate` | The gate: the checker's report, then the statement policy. Only exit code 0 counts as complete |
| `pnpm exec evidence list` | Every enrolled function with its addresses |
| `pnpm exec evidence inspect '<address>'` | One function and its statements |
| `pnpm exec evidence check --only <file or address>` | The checker's report for one file or function |

Until the first document exists, the checker reports `evidence-files-empty` and the analysis is incomplete.

## What the gate proves

The checker refuses a function missing a statement or a selected contract clause, duplicate evidence, an exclusion, an unresolvable or out-of-population target, and a document whose H1 names no enrolled function.

`pnpm predicate` also refuses what the checker accepts:

- a statement written in source code instead of a predicate document;
- a statement that represents several functions;
- a statement that cites its own function instead of a selected contract clause;
- one text repeated for two statements.

Neither judges whether a statement is true. After changing a function or helper, review the statement of every public function that reaches it.
