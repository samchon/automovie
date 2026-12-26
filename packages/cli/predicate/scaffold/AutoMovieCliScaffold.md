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

Both `name` (via `assertPackageName`) and `member` (via `assertMemberPath`, src/internal/scaffold/assertMemberPath.ts:14-35, called at src/internal/scaffold/createScaffold.ts:18-21) are validated before assembly. Empty, absolute, backslash, parent-traversal and nonportable member paths are refused with a clear message naming the member.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It reads the installation's properties and this package's files, returns a map without a prototype and writes nothing. It keeps no state between calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/scaffold/AutoMovieCliScaffold.test.ts covers standalone productions, workspaces with nested members, refused package names (`""`, `"Bad Name"`, `"../escape"`) and unsafe member paths (`""`, `"../outside"`, `"ads/../outside"`, `"a\\b"`, `"/abs"`, `"C:/abs"`, `"ads//film"`, `"ads/"`, `"."`, `"con"`); src/internal/scaffold/createScaffold.test.ts varies titles, line endings and source collisions. Verified on Windows (8/8 tests passed in AutoMovieCliScaffold.test.ts).

- satisfied: true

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

src/scaffold/AutoMovieCliScaffold.test.ts calls `AutoMovieCliScaffold.isInstruction` directly on `AGENTS.md`, `.agents/automovie.json`, `.agents/skills/motion/SKILL.md`, project files and near misses (`package.json`, `README.md`, `.agents`, `agents/x.md`, `AGENTS.md.bak`, `movies/.agents/x.md`, `movies/AGENTS.md`). Verified on Windows.

- satisfied: true

# src/scaffold/AutoMovieCliScaffold.ts#AutoMovieCliScaffold.renderWorkspace

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

New settings list every published SDK package at this version, the third-party ranges and the build policy; an existing file gains only missing entries and keeps overrides, anchors and comments, and an unchanged file is returned byte for byte (src/internal/scaffold/completeScaffoldWorkspace.ts:19-108).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Malformed YAML, non-mapping sections, excluded members and invalid `member` paths (validated via `assertMemberPath` at src/internal/scaffold/completeScaffoldWorkspace.ts:62) are refused before writing or returning any workspace text.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

It reads this package's generated settings and the manifests beside linked local packages of `directory`, writes nothing and returns text. `yaml` loads only on this path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/writeScaffold.test.ts calls the public function on an existing file; renderScaffoldWorkspace.test.ts and completeScaffoldWorkspace.test.ts vary new layouts, linked siblings under other folder names, anchors, overrides and malformed files on the functions behind it; scripts/e2e-template.ts installs the rendered file. CI job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed, on Linux only.

- satisfied: true
