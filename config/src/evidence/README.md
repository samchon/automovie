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

The H1 names one selected function using its package-root address as `pnpm exec evidence list` prints it. Beneath it, one `## @evidence <contract path>#<heading-slug>` section answers each selected contract `h2` clause in English prose and ends with its [satisfied line](#satisfied-lines).

```md
# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The function declares only the foot contact outcome; the Motion compiler computes the pose and contact.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its call path reaches no renamed or moved calculation and only genuine Motion compiler paths.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK foot-plant test verifies the compiled contact pose, option effects and impossible-input refusals.

- satisfied: true
```

## Satisfied lines

Every `##` section of a Markdown file below `predicate/` ends with the line `- satisfied: true` or `- satisfied: false`, spelled exactly so. The check lists each section that does not end with `- satisfied: true`, then the totals by kind, and fails if it lists any.

| Kind | Meaning |
| --- | --- |
| `missing` | The section has no such line. |
| `false` | The section says that the function does not keep the clause. |
| `malformed` | The line has another spelling or value, is not the last line of the section, or is not the only one. |
| `no section` | The file has no `##` section. |

A package whose `predicate/` folder is missing or holds no Markdown file fails. A heading or line inside fenced code does not count.

To connect a package, set its `evidence` script to `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON ../../config/check-evidence.ts`. Add the package to `check-predicate.ts` so that the root command and CI check it too.

## Commands

`pnpm evidence` at the repository root checks both packages and is what CI runs. After the checker's report it prints the statements that the repository's policy refuses although the checker accepts them, such as one text repeated for two functions, and the sections that are not [satisfied](#satisfied-lines). Only its exit code of 0 counts as complete.

Run the other commands inside either package. They apply the checker without that policy. `pnpm evidence` also checks the satisfied lines of the whole package, with every option.

| Command | Purpose |
| --- | --- |
| `pnpm evidence` | The checker's report for the package |
| `pnpm evidence --only <file or address>` | The checker's report for one file or function |
| `pnpm exec evidence list` | Every enrolled function with its addresses |
| `pnpm exec evidence inspect '<address>'` | One function and its statements |

A claim whose predicate folder holds no document reports `evidence-files-empty`, and the analysis is incomplete with exit code 2. A function without a statement for a clause reports `graph-checklist-missing` with exit code 1.
