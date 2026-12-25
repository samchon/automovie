# src/command/IAutoMovieAddCommand.ts#IAutoMovieAddCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The request writes one workspace member, which reads the root's skills from its own depth. src/internal/scaffold/runAdd.test.ts resolves that link for folders one and four levels deep, and keeps an existing member's name and files. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The folder outside the workspace, a nonportable name, an excluded folder and a taken or refused package name are refused before any write (src/internal/scaffold/readMemberPath.ts, selectMemberPattern.ts, choosePackageName.ts). But the root is only checked to hold a `pnpm-workspace.yaml` (src/internal/scaffold/runAdd.ts:21-24), so `add` inside a standalone production exits 0 and turns it into a workspace. Reproduced. A YAML error there is reported without the file's name (lines 26-28). Repair: refuse a standalone production, or document the conversion and report it, and name the file in the parse error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Broken. `directory` is documented as a folder, but with `force` a regular file is accepted: the workspace file gains it as a member, then the run fails with `EEXIST` (src/internal/scaffold/writeScaffold.ts:41-45 before line 65). Reproduced with `add notes.txt --force`. Repair: refuse a target that is not a folder before the workspace file is completed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/runAdd.test.ts varies Korean folder names, depths, two members of one name and an excluded folder; readScaffoldArguments.test.ts and runCliCommand.test.ts parse and dispatch the request; scripts/e2e-template.ts adds a member from the packed launcher. CI job 160235514070 and `e2e` run 51829696225 passed on `0c3c9c9833`. No test adds into a file, into a standalone production or over a damaged workspace file, and Windows is unverified although folder names are its subject.

- satisfied: false
