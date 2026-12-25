# src/scaffold/IAutoMovieCliWorkspaceRequest.ts#IAutoMovieCliWorkspaceRequest

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The text to complete and the folder its links resolve from are what `renderWorkspace` needs to keep a user's settings and add only missing entries.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Malformed `source` is refused with the parser's error or the name of the mapping that is wrong.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Both inputs are explicit; the working directory is read only if `directory` is relative.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/writeScaffold.test.ts passes it to the public function, and renderScaffoldWorkspace.test.ts and completeScaffoldWorkspace.test.ts vary sources and linked layouts. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed them.

- satisfied: true

# src/scaffold/IAutoMovieCliWorkspaceRequest.ts#IAutoMovieCliWorkspaceRequest.ICreate

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The kind decides only whether member globs are listed; the catalogs and build policy are the same (src/internal/scaffold/renderScaffoldWorkspace.ts:28-45).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The output depends on the kind and this package's generated settings and version; an unreadable input throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It takes no directory or text, and nothing is written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

renderScaffoldWorkspace.test.ts covers both kinds on a package with its own version and catalogs, and scripts/e2e-template.ts installs a created production. CI job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed.

- satisfied: true

# src/scaffold/IAutoMovieCliWorkspaceRequest.ts#IAutoMovieCliWorkspaceRequest.IComplete

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

Completion keeps what the file already holds and adds what is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken. `member` is written as a pattern without any check of its form or of its staying under `directory` (src/internal/scaffold/completeScaffoldWorkspace.ts:61-81). Repair: validate it as `add` does.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The request names the file's text, its folder and one member; nothing is written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven for a member: src/internal/scaffold/completeWorkspaceFile.test.ts and runAdd.test.ts pass valid members only.

- satisfied: false

# src/scaffold/IAutoMovieCliWorkspaceRequest.ts#IAutoMovieCliWorkspaceRequest.Input

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The two operations cover new settings and completion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken through `IComplete.member`. See that unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The discriminant alone selects the operation; no module state does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Both discriminants are tested on unrelated sources, but no test refuses a bad member. See `IComplete`.

- satisfied: false
