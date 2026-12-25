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

`member` is validated via `assertMemberPath` (src/internal/scaffold/completeScaffoldWorkspace.ts:62, assertMemberPath.ts:14-35) before selecting or adding any workspace pattern, refusing empty, absolute, backslash, traversal and nonportable paths.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The request names the file's text, its folder and one member; nothing is written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/scaffold/AutoMovieCliScaffold.test.ts calls `AutoMovieCliScaffold.renderWorkspace` with `type: "complete"` on invalid member paths (`""`, `"../outside"`, `"a\\b"`, `"/abs"`, `"ads//film"`, `"con"`) and asserts refusal; completeWorkspaceFile.test.ts and runAdd.test.ts cover valid members (verified on Windows).

- satisfied: true

# src/scaffold/IAutoMovieCliWorkspaceRequest.ts#IAutoMovieCliWorkspaceRequest.Input

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The two operations cover new settings and completion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Both `ICreate` and `IComplete` validate their inputs before returning YAML, including `IComplete.member` via `assertMemberPath`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The discriminant alone selects the operation; no module state does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Both discriminants are tested on unrelated sources, and src/scaffold/AutoMovieCliScaffold.test.ts refuses invalid members on `IComplete` (verified on Windows).

- satisfied: true
