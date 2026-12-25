# src/scaffold/IAutoMovieCliScaffoldProps.ts#IAutoMovieCliScaffoldProps

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The three kinds give the three layouts, and src/scaffold/AutoMovieCliScaffold.test.ts resolves the instruction links of each. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken through `IWorkspaceProduction`, whose `member` is admitted unchecked. See that unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The union carries every input of an installation; `create` reads no environment value or module state beside it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven for refusals of names and members. See `AutoMovieCliScaffold.create`.

- satisfied: false

# src/scaffold/IAutoMovieCliScaffoldProps.ts#IAutoMovieCliScaffoldProps.IProduction

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A production receives its instructions, project files and catalogs. src/scaffold/AutoMovieCliScaffold.test.ts checks its links and names, and scripts/e2e-template.ts installs, builds and lints one. CI job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

It adds only the discriminant to `INames`; the name is checked by npm's rules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It names no path, so nothing outside the returned map depends on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

The tests above pass it to the public `create`, and createScaffold.test.ts adds a Korean title on the function behind it.

- satisfied: true

# src/scaffold/IAutoMovieCliScaffoldProps.ts#IAutoMovieCliScaffoldProps.IWorkspace

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A workspace root receives the shared instructions and member catalogs. src/scaffold/AutoMovieCliScaffold.test.ts checks its links with a nested member, and scripts/e2e-template.ts creates one from the packed launcher. CI never runs a pnpm installation of the workspace layout, so that stays unverified.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

It adds only the discriminant to `INames`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It names no path, so nothing outside the returned map depends on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

The public link tests and the `e2e` launcher check, passed in CI on `0c3c9c9833`, use it. The pnpm installation of a workspace remains unverified, as the scaffold skill records.

- satisfied: true

# src/scaffold/IAutoMovieCliScaffoldProps.ts#IAutoMovieCliScaffoldProps.IWorkspaceProduction

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A member receives its project files and links to the root's skills from its own depth. src/scaffold/AutoMovieCliScaffold.test.ts resolves them at `ads/spring/member`, and src/internal/scaffold/runAdd.test.ts at one and four levels.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken. `member` is documented as the path from the workspace root with forward slashes, but `create` accepts `../outside` and `a\b` and returns wrong skill links (src/internal/scaffold/createScaffold.ts:19-22). Reproduced. Repair: validate it where it enters.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The member path is the only location it brings, and `create` computes links from it without reading the workspace.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven for refusals: the tests cover valid members only.

- satisfied: false

# src/scaffold/IAutoMovieCliScaffoldProps.ts#IAutoMovieCliScaffoldProps.INames

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

`name` fills `package.json` and `title` the README heading, and no token remains. src/scaffold/AutoMovieCliScaffold.test.ts asserts that.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

`name` is refused with npm's reasons (src/internal/scaffold/assertPackageName.ts:8-17). `title` is any text and is inserted literally, also when it looks like a token.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The two texts are the only names an installation takes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

createScaffold.test.ts varies a Korean title and one holding replacement syntax on the function behind `create`, but no test gives `create` a name npm refuses. Repair: add that case.

- satisfied: false
