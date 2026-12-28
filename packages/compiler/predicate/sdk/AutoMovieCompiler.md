# src/AutoMovieCompiler.ts#AutoMovieCompiler.IProps.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The member is a host callback from an entry name to a bundle identity. The session compares only the returned `compilerDigest` (`src/internal/records/createDatabase.ts:85`). The inputs are the entry name and the host's answer; no declaration content, action, body or kind of object is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The callback is read only when the database takes a snapshot of an entry (`src/internal/records/createDatabase.ts:85`). The first answer fixes the session's bundle, and a different digest closes the session (`:89-92`), so a retained pin cannot read results of another program. Omission fixes one bundle, as the JSDoc says. No budget or format belongs to this member, and nothing is persisted by it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

A bundle digest change detected inside an active transaction now invalidates the session without throwing (`src/internal/records/createDatabase.ts`, `invalidate`/`finish`) and returns a `stale` finding. Public tests in `src/AutoMovieCompiler.test.ts:234` (17/17 PASS locally) and `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) verify `update`, `replace`, retained pins, family views, opened entry views and mid-transaction nested snapshots all answer `stale` after a digest change while already-prepared readers retain their data.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.audit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the given compile results alone: their success, errors, warnings, statements, limits and pairs (`src/internal/audit/auditStagings.ts`). Findings are sorted by their `kind` (`OPEN`), which is a class of fault, not of subject. No action, body or object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The function reads no session state, changes no input and computes nothing about movement: it classifies what `staging.compile` already measured, and its JSDoc says so (`src/AutoMovieCompiler.ts:81`). It has no capacity or round limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`auditStagings` (`src/internal/audit/auditStagings.ts`) now judges both `undecided` warnings and any unsettled `report.rounds` entries as `unverified` (never `passed`), and the facade JSDoc documents that an empty list has zero failed or unverified items and returns `passed` with `items: []`. Verified through the public static in `src/AutoMovieCompilerFacade.test.ts` (empty list, real passing staging, failed demand, and unsettled `report.rounds`) alongside `src/internal/audit/auditStagings.test.ts` (6/6 PASS locally).

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.createSharedStore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Entries are keyed by query name, the caller's `version`, the session's code version and the input version (`src/internal/records/createSharedStore.ts`, `compositeKey`). The budget sees only byte charges. No declaration content or kind of object is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Opaque answers are measured by walking their reachable buffers, strings, collections and object slots in `src/internal/records/acceptAnswer.ts` (`inspectOpaque`), so both session capacity and shared-store `capacity` bound shareable opaque answers (including `registerSurfaces.ts`) by real byte size rather than a flat 8 bytes. `src/internal/records/createSharedStore.ts` and `src/AutoMovieCompiler.ts` state the origin and unit of the default `2^28`-byte (256 MiB, one quarter of the `2^30`-byte default session budget) capacity, the 8-byte minimum reference-slot floor (`MIN_ENTRY_BYTES`), and that an entry which does not fit is not stored while the others stay until `close()`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Public reuse is verified in `src/modelIncremental.test.ts:553` and `src/internal/records/createSharedStore.test.ts` (passed on CI at `d7d2963f66`). `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) additionally verifies `RangeError` for invalid capacities (`-1`, `NaN`, `-Infinity`, `1.5`), real byte accounting (`>= 4096` bytes) for opaque `Float64Array` answers, rejection of oversized opaque entries, cross-session reuse, and `bytes <= capacity` once the store is full.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.decode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the bytes. The static passes them to the plain-content codec of `@automovie/geometry` (`src/AutoMovieCompiler.ts:117`), which knows value kinds and buffer types, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It is a thin wrapper whose JSDoc in `src/AutoMovieCompiler.ts` cites `AutoMovieGeometryPlainContentOperations.decodePlainContent` and the canonical framed binary format of `encodePlainContent`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The JSDoc in `src/AutoMovieCompiler.ts` states the integrity-digest precondition (`AutoMovieCompiler.digest` or `AutoMovieCompilerMotionLoading.load`), `RangeError` on truncation/invalid lengths/trailing bytes, `TypeError` on unknown tags or buffer kinds, and that an unchecked bit flip inside a scalar decodes to the altered scalar. `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) verifies round trip, offset `Uint8Array` views, truncation at every prefix, trailing bytes, unknown value tag, unknown buffer kind, and unchecked scalar bit flip through `AutoMovieCompiler.decode`.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The text is made from the finding's fields alone: severity, sources, path, iterations, location, reason, expected, value, fix, feasible set and causes (`src/internal/diagnostics/describeFinding.ts`). No subject is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

A pure formatter of one finding: it reads no session, keeps nothing and changes nothing. It has no limit and no format that another program reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`placeOf` in `src/internal/diagnostics/describeFinding.ts` now renders `renderPath(segments)` whenever `path` is empty and `segments` is non-empty, preserving stored-motion byte offsets (`$.bytes[12]`). Verified through the public static `AutoMovieCompiler.describe` on a real truncated archive refusal in `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) alongside `src/internal/diagnostics/describeFinding.test.ts` (5/5 PASS locally).

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.digest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the value. The static passes it to `digestPlainContent` of `@automovie/geometry` (`src/AutoMovieCompiler.ts:107`), which tells value kinds apart and knows no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It is a thin wrapper whose JSDoc in `src/AutoMovieCompiler.ts` cites `AutoMovieGeometryPlainContentOperations.digestPlainContent`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) verifies `AutoMovieCompiler.digest` for key-order independence, `-0` versus `+0`, typed arrays, offset subarray views, and `TypeError` refusal of functions, symbols and circular references.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.encode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the value. The static copies the bytes that `encodePlainContent` of `@automovie/geometry` gives (`src/AutoMovieCompiler.ts:112-113`); that encoder knows value kinds, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The returned array is an isolated copy, so callers share no memory. The JSDoc in `src/AutoMovieCompiler.ts` cites `AutoMovieGeometryPlainContentOperations.encodePlainContent` for the framed binary format.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) verifies `AutoMovieCompiler.encode` for canonical byte parity across key order, copy isolation, offset views, round trip through `decode`, and `TypeError` refusal of non-plain values.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.jobAddress

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The address is the digest of `[name, sdkIdentity, identity]` (`src/internal/job/jobAddress.ts`), three strings that the caller gives. None is interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Both `src/AutoMovieCompiler.ts` and `src/internal/job/jobAddress.ts` cite `AutoMovieGeometryPlainContentOperations.digestPlainContent` and state the exact canonical tuple order `[name, sdkIdentity, identity]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) calls `AutoMovieCompiler.jobAddress` directly and verifies equal parts give one address while changing `name`, `identity`, `sdkIdentity`, or swapping argument order each changes the address.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.prototype.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The entry name selects a forest of the session, and the view starts with no family wrappers (`src/AutoMovieCompiler.ts:171-174`). No declaration content or kind of object decides anything.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Opened entry views now own an isolated `viewState` lifetime (`src/internal/session/AutoMovieCompilerModule.ts`, `src/internal/session/createSession.ts`). Calling `close()` or disposing via `using view = compiler.open(entry)` closes only that entry view (refusing subsequent reads, edits, pins and jobs on it as `stale`) while leaving the root session and every other entry view open; closing the root session still closes all entry views. The JSDoc of `open` and `close` states this contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Public tests cover independent entries, edits, pins, refused batches, lazy family registration and fresh-session parity (`src/AutoMovieCompiler.test.ts`, 17/17 PASS locally), and `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) verifies `using view = compiler.open(...)` closes only that view while root and sibling views continue editing and reading, and closing the root invalidates sibling views.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.refresh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are a source identity string, the host's build function and the previous bundle (`src/internal/bundle/refresh.ts`). Bytes are digested, never interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It builds only when the identity changed, digests only what was built, copies the built bytes so that the caller's buffer is not shared, and keeps no state. An unchanged digest returns `bytes: null`, as the facade JSDoc says (`src/AutoMovieCompiler.ts:121`). It has no limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/internal/bundle/refresh.ts` refuses both thrown build errors and empty 0-byte builds with a `storage` finding at `$.bundle` (`segments: ["bundle"]`), documented on `AutoMovieCompiler.refresh`. `src/AutoMovieCompilerFacade.test.ts` (10/10 PASS locally) and `src/internal/bundle/refresh.test.ts` (1/1 PASS locally) verify all reuse cases (initial isolated copy, unchanged identity skip, changed identity with equal bytes returning `bytes: null`, changed bytes reload), thrown build error finding kind/path, and empty-bundle refusal through `AutoMovieCompiler.refresh`.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.statelessFilm

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`statelessFilm` delegates directly to `AutoMovieFilmOperations.stateless()` (`src/internal/session/statelessFilm.ts`). It reads no declarations, opens no session, and names no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The call constructs no compiler database, registers no queries, and retains no module-level cache. Domain clock, camera/inspection, lighting, buildup, attention, transport, retained-production `sound`/`schedule`/`events`, loudness and delivery planning belong to `@automovie/film`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/AutoMovieCompilerFacade.test.ts` verifies that `AutoMovieCompiler.statelessFilm()` exposes the complete stateless film surface (`clock`, `crop`, `pinhole`, `keypoints`, `occlusion`, `boundary`, `lighting`, `buildup`, `attention`, `playback`, `audioStarts`, `sound`, `schedule`, `events`, loudness and delivery planners) and matches the corresponding `compiler.film` members without opening a session.

- satisfied: true

# src/AutoMovieCompiler.ts#AutoMovieCompiler.statelessMotion

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`statelessMotion` delegates directly to `installMotion()()` (`src/internal/session/statelessMotion.ts`, `src/internal/placed-continuity/installMotion.ts`), which reads no declarations and binds only kinematics motion readers, physics inspection and placed-continuity measurement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The call constructs no compiler database, registers no queries, and returns one frozen `IAutoMovieCompilerMotion` family with no module-level cache. Domain motion and physics calculations belong to `@automovie/kinematics` and `@automovie/physics`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/AutoMovieCompilerFacade.test.ts` verifies that `AutoMovieCompiler.statelessMotion()` returns a frozen motion family exposing `audit.inspection.continuity` and matches `compiler.motion` results without opening a session.

- satisfied: true
