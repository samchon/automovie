# src/scaffold/AutoMovieCliScaffold.ts#AutoMovieCliScaffold.deriveProjectName

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

It returns a name and writes nothing. The name is what `create` then validates and installs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The result depends on the folder name and the taken set alone (src/internal/scaffold/derivePackageName.ts:16-32). A folder that spells nothing, or a name npm refuses, throws and names `--name`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

A relative folder resolves against the working directory, as documented; nothing is read from disk or written, and the taken set is not changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/scaffold/AutoMovieCliScaffold.test.ts calls it with a spaced name, Korean, a taken name and `.`; src/internal/scaffold/derivePackageName.test.ts, the function it forwards to, adds Greek, decomposed Hangul and three refusals. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed them.

- satisfied: true

# src/scaffold/AutoMovieCliScaffold.ts#AutoMovieCliScaffold.create

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

Files come from the plan `scripts/prepare.ts` derives from the tracked files in code-unit order; line endings become LF, tokens are filled and source notes leave the instructions (src/internal/scaffold/createScaffold.ts:16-70). src/scaffold/AutoMovieCliScaffold.test.ts resolves every link and anchor with its own checker, requires every skill page to be reachable from `AGENTS.md` in a production and in a workspace with a nested member, and finds every SDK name in the catalog with no note or token left. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed it; the two instruction pages changed since add no link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The name is checked with npm's rules, but `member` is not checked at all (src/internal/scaffold/createScaffold.ts:19-22). Reproduced: `member: "../outside"` and `member: "a\\b"` both return a production whose skill links read `../.agents/skills`, which for the first is outside the workspace and for the second is one level short. Only the CLI validates the path (src/internal/scaffold/readMemberPath.ts). Repair: refuse in `create` a member that is empty, absolute, leaves the root, holds a backslash or a nonportable segment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It reads the installation's properties and this package's files, returns a map without a prototype and writes nothing. It keeps no state between calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven for refusals. The public tests cover both layouts and a member at `ads/spring/member`, and src/internal/scaffold/createScaffold.test.ts varies titles, line endings and a colliding source on the function behind it. No test gives `create` a refused name or a member outside its root. Repair: add both with the check above.

- satisfied: false

# src/scaffold/AutoMovieCliScaffold.ts#AutoMovieCliScaffold.isInstruction

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

It selects exactly `AGENTS.md` and paths below `.agents/` (src/internal/scaffold/isScaffoldInstruction.ts:5-7), the set the installer updates while keeping every other file of the project.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

It is a total function of the path text with no refusal to give. Its documented input is a key of `create`'s map, with forward slashes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It reads its argument alone and changes nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven directly. src/internal/scaffold/writeScaffold.test.ts only uses it to pick one instruction and one project file of a shipped map; no test calls it on paths outside that map. Repair: add cases for `AGENTS.md`, a page below `.agents/`, a project file and near misses such as `agents/x.md`, `AGENTS.md.bak` and `movies/.agents/x.md`.

- satisfied: false

# src/scaffold/AutoMovieCliScaffold.ts#AutoMovieCliScaffold.renderWorkspace

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

New settings list every published SDK package at this version, the third-party ranges and the build policy; an existing file gains only missing entries and keeps overrides, anchors and comments, and an unchanged file is returned byte for byte (src/internal/scaffold/completeScaffoldWorkspace.ts:19-108).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Malformed YAML, a mapping that is not one and an excluded member are refused. `member` itself is unchecked (src/internal/scaffold/completeScaffoldWorkspace.ts:61-81): a value with a backslash, or one outside `directory`, is written into `packages` as a pattern that does not name that folder or leaves the workspace. Repair: validate `member` as the CLI does before writing it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It reads this package's generated settings and the manifests beside linked local packages of `directory`, writes nothing and returns text. `yaml` loads only on this path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/writeScaffold.test.ts calls the public function on an existing file; renderScaffoldWorkspace.test.ts and completeScaffoldWorkspace.test.ts vary new layouts, linked siblings under other folder names, anchors, overrides and malformed files on the functions behind it; scripts/e2e-template.ts installs the rendered file. CI job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed, on Linux only.

- satisfied: true
