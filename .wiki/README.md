# .wiki

Campaign knowledge base for the `campaign/performance` branch. Contents are frozen at 2026-12-10 ~02:04 KST as of code close-out head 76254a6cbd. Although `.wiki/` stays in `.gitignore`, it is temporarily force-committed on `campaign/performance` for cross-machine handover; run `git rm -r .wiki` before merging PR #5016.

Every worker keeps its dossiers here current: correct or delete stale facts the moment they are discovered, and write new findings at the first moment they are verified. Write under the [prompting documentation rules](../.agents/skills/prompting/documentation.md).

## Tree

| Folder | Holds |
| --- | --- |
| `issues/` | `dossier.md`: verdict, owner and dependencies per GitHub issue; resolved-awaiting-merge table with evidence commits; cross-owner requests |
| `oss/` | Reusable open-source findings: rigging standards, solver speed, precompute sampling, render readback and clone identity, scaffold-cli |
| `performance/` | Measurements: motion baseline and per-owner rows, render findings and GPU inventory, scaffold-cli startup numbers |
| `optimization/` | Motion solver optimization dossiers: `plan.md`, `solve-structure.md`, `fail-fast.md`, `rebaseline.md` |
| `visual/` | Capture inventory and per-round visual findings: archetypes, combat scope, entity archetypes, everyday exercise, polygon man |
| `architecture/` | Package maps and shared state: machine lock, motion-core and render maps, type-watch |
| `scaffold/` | Scaffold and CLI completeness audit, capability gaps |
| `ci/` | CI red inventory, causes, fixes and verification state |

## Standing rules for every writer

- Type errors are read from `/type.watch.log` (the shared `pnpm test:types:watch`). Never run `ttsc` directly.
- No scratch, log or temporary files anywhere in the checkout. `.wiki` and the gitignored capture folders are the only stores.
- One writer per source file. Commit only your own paths with `git commit --only -- <paths>`.
- Full test suites run only in CI. Locally run only the affected cases, once per development round, batched.
- CI is the verification engine: develop the whole scope, commit and push one batch, review the diff while CI runs, then fix from the CI results. Campaign-only CI jobs may be added through a request to `tests-ci` and are removed before merge.
- A request to another owner goes under `## Cross-owner requests` in `issues/dossier.md`; delete it when done. A verified gap with no issue goes there as a request to `triage-wiki`.
