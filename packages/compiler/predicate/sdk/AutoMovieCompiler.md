# src/AutoMovieCompiler.ts#AutoMovieCompiler.IProps.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The member is a host callback from an entry name to a bundle identity. The session compares only the returned `compilerDigest` (`src/internal/records/createDatabase.ts:85`). The inputs are the entry name and the host's answer; no declaration content, action, body or kind of object is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The callback is read only when the database takes a snapshot of an entry (`src/internal/records/createDatabase.ts:85`). The first answer fixes the session's bundle, and a different digest closes the session (`:89-92`), so a retained pin cannot read results of another program. Omission fixes one bundle, as the JSDoc says. No budget or format belongs to this member, and nothing is persisted by it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Only the edit path is verified: `edits refuse a changed bundle and a closed entry` (`src/AutoMovieCompiler.test.ts:234`, passed on CI at `d7d2963f66`) checks that `update` and `replace` answer `stale`. No test shows what a pin, a query, a family view or a prepared reader answers after the digest changes. By reading the code, a change that a nested snapshot notices during a transaction calls `close()`, whose `idle()` throws (`src/internal/records/createDatabase.ts:80-83`, `:293`) instead of giving a `stale` finding; this was not run. Repair: add public-session tests for every surface after a bundle change, including a change during a computation, and answer `stale` there.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.audit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the given compile results alone: their success, errors, warnings, statements, limits and pairs (`src/internal/audit/auditStagings.ts`). Findings are sorted by their `kind` (`OPEN`), which is a class of fault, not of subject. No action, body or object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The function reads no session state, changes no input and computes nothing about movement: it classifies what `staging.compile` already measured, and its JSDoc says so (`src/AutoMovieCompiler.ts:81`). It has no capacity or round limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`auditStagings` reads no `report.rounds`. The compiler records meeting rounds that stopped at their limit only there (`src/internal/staging-compilation/playLeg.ts:202-221`), and `tellMissed.ts` writes no finding for them, so an audit can answer `passed` for a meeting that never settled unless a pair or a statement also reports it; no test settles which. An empty list also answers `passed`. The six tests of `src/internal/audit/auditStagings.test.ts` (passed on CI at `d7d2963f66`) call the internal function, not `AutoMovieCompiler.audit`. Repair: judge `report.rounds` as `unverified`, decide what an empty list means, and test through the public static on a real exhausted compile.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.createSharedStore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Entries are keyed by query name, the caller's `version`, the session's code version and the input version (`src/internal/records/createSharedStore.ts`, `compositeKey`). The budget and eviction see only byte charges and visit marks. No declaration content or kind of object is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The byte budget does not bound what the store holds. An opaque answer is charged 8 bytes whatever it is (`src/internal/records/acceptAnswer.ts:52`), and a shareable opaque record writes that charge to the store (`src/internal/records/keepAnswer.ts:78`; the `1024` fallback cannot be reached). The staging surfaces are opaque and shareable (`src/internal/staging-compilation/registerSurfaces.ts`). The default of 2^28 bytes states a unit but no origin (`createSharedStore.ts:10`), the 8-byte floor is unexplained (`:102`), an entry larger than the capacity is dropped without the JSDoc saying so, and the reference names Salsa but not the source of the SIEVE algorithm. Repair: charge opaque answers by a measured or declared size, state the origin of the default and what happens at the limit, and cite SIEVE.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Public reuse is verified: `reuses invariant model queries across sessions via sharedStore and balances evicted store bytes back to zero` (`src/modelIncremental.test.ts:553`) compares two sessions with a fresh `capacity: 0` session and counts executions, and `src/internal/records/createSharedStore.test.ts` varies input, code version, eviction and close (all passed on CI at `d7d2963f66`). No test reaches the `RangeError` for an invalid capacity (`createSharedStore.ts:26-30`), and no test bounds the memory of opaque answers. Repair: add both.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.decode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the bytes. The static passes them to the plain-content codec of `@automovie/geometry` (`src/AutoMovieCompiler.ts:117`), which knows value kinds and buffer types, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It is a thin wrapper of `AutoMovieGeometryPlainContentOperations.decodePlainContent`, and its JSDoc cites only `encode`, not the service that does the work (`src/AutoMovieCompiler.ts:116`). Repair: cite the geometry service and its byte format in the JSDoc.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Damaged bytes are not refused cleanly. The geometry decoder asks for bytes whose digest was already compared, and this static compares none: truncated input throws `RangeError` or `TypeError` with no finding, and a changed number decodes silently. The JSDoc states neither. The compiler has no public test of truncation, bit corruption, offset views or round trip for this static; `packages/host/src/internal/page/loadMotionArchive.test.ts` only decodes good bytes. Repair: state the precondition and the exceptions, or verify and refuse, and test each case through the static.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The text is made from the finding's fields alone: severity, sources, path, iterations, location, reason, expected, value, fix, feasible set and causes (`src/internal/diagnostics/describeFinding.ts`). No subject is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

A pure formatter of one finding: it reads no session, keeps nothing and changes nothing. It has no limit and no format that another program reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The place of some findings is lost. `placeOf` prints `path` and never `segments`, while stored-motion refusals set `path: ""` and carry the byte offset only in `segments: ["bytes", place]` (`src/internal/motion-archive/refuseStored.ts:18`, `readStored.ts:34`). Described load and store findings therefore name no byte offset. `describeFinding.test.ts` calls the internal function; no compiler test calls the public static. Repair: render `segments` when `path` is empty, and test a byte-offset finding through the static.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.digest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the value. The static passes it to `digestPlainContent` of `@automovie/geometry` (`src/AutoMovieCompiler.ts:107`), which tells value kinds apart and knows no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It is a thin wrapper whose JSDoc names SHA-256 but not the geometry service that fixes the canonical form (`src/AutoMovieCompiler.ts:106`). Repair: cite `AutoMovieGeometryPlainContentOperations` there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

No test calls `AutoMovieCompiler.digest`. Key-order independence, `-0`, typed arrays, offset views and refusal of non-plain values are not verified through the public SDK. Repair: add public tests of those variations.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.encode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the value. The static copies the bytes that `encodePlainContent` of `@automovie/geometry` gives (`src/AutoMovieCompiler.ts:112-113`); that encoder knows value kinds, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The returned array is a copy, so callers share no memory. It is a thin wrapper, but its JSDoc does not cite the geometry service that defines the framed format (`src/AutoMovieCompiler.ts:111`). Repair: cite `AutoMovieGeometryPlainContentOperations` there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

No compiler test calls `AutoMovieCompiler.encode`. Byte parity across key order, offset views, round trip and refusal of non-plain input are unverified through the compiler's public SDK; `packages/host` uses the static in production code only. Repair: add those tests.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.jobAddress

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The address is the digest of `[name, sdkIdentity, identity]` (`src/internal/job/jobAddress.ts`), three strings that the caller gives. None is interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It is a thin wrapper of `digestPlainContent` of `@automovie/geometry`, and neither the public JSDoc (`src/AutoMovieCompiler.ts:67`) nor the helper cites it. Repair: cite the service and state the order of the three parts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

No test calls `AutoMovieCompiler.jobAddress`. `src/internal/job/createJobQueue.test.ts` varies the name and SDK identity through the internal queue only, and never the input identity alone. Repair: test through the public static that each part changes the address and that equal parts give one.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.prototype.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The entry name selects a forest of the session, and the view starts with no family wrappers (`src/AutoMovieCompiler.ts:171-174`). No declaration content or kind of object decides anything.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

A view is not isolated in its lifetime. `openEntry` copies every field, `owned: true` included (`src/internal/session/AutoMovieCompilerModule.ts:92-97`), so `close()` or `using view = compiler.open("b")` closes the whole session for the root view and every other entry (`:148-150`). The JSDoc of `close` says it closes entry views, not that a view closes its root; `open` says nothing. Repair: give an opened view no ownership, or state on `open` that closing any view closes all.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Public tests cover independent entries, edits, pins, refused batches, lazy family registration shared by entries and parity with a fresh session (`src/AutoMovieCompiler.test.ts:63`, `:326`, `:536`, `:578`; 17 of 17 passed on CI at `d7d2963f66`). None closes an opened view or reads another view afterwards, which is the behavior found above. Repair: add that test.

- satisfied: false

# src/AutoMovieCompiler.ts#AutoMovieCompiler.refresh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are a source identity string, the host's build function and the previous bundle (`src/internal/bundle/refresh.ts`). Bytes are digested, never interpreted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It builds only when the identity changed, digests only what was built, copies the built bytes so that the caller's buffer is not shared, and keeps no state. An unchanged digest returns `bytes: null`, as the facade JSDoc says (`src/AutoMovieCompiler.ts:121`). It has no limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

A failed build gives a `storage` finding, but `src/internal/bundle/refresh.test.ts` calls the internal function, asserts only that the failure is not a success, and no compiler test calls `AutoMovieCompiler.refresh`. An empty build result is accepted as a bundle. Repair: test the public static, the finding's kind and place, the three reuse cases, and decide what empty bytes mean.

- satisfied: false
