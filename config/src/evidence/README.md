# Predicate statements

Every public function of the cleanup targets owes one statement here. A statement proves, from the function's implementation and every helper it reaches, that the function computes nothing itself.

The [motions](../../../packages/motions/evidence.config.ts) and [archetypes](../../../packages/archetypes/evidence.config.ts) configurations enroll the functions: everything exported from `packages/motions/src/primitives` (without `compiler`), `packages/motions/src/templates` and `packages/archetypes/src` (without `internal` and `executable`), including namespace members, static and instance methods, and functions that barrels re-export. Each one is public through its package entry.

## The obligation {#obligation}

State that the function only does what its kind allows, and that the compiler of its kind performs every calculation its result needs.

| Kind | Allowed | Compiler |
| --- | --- | --- |
| Motion primitive | Declares goals, contacts, constraints, freedoms, clocks and effects | Motion compiler |
| Motion template | Combines primitives: what happens, when and with whom | Motion compiler |
| Archetype family or shared base | Declares dimensions, parts, connections, joints, materials, mass properties and contact sites, and no motion | Model compiler |
| Room, building, terrain, lift or ride | Declares the layout data | Environment compiler |
| Playback reader | Reads a compiled result | The compiler that produced it |

A calculation is any value that would have to be computed again when the body, the scene, a neighbouring part or a neighbouring action changed. [The compiler computes all motion](../../../packages/motions/.agents/skills/action-design/principle.md) and [the compiler builds every model](../../../packages/archetypes/.agents/skills/construction/principle.md) give the tests for a hidden calculation.

The statement names:

1. The function's kind and what it declares, combines or reads, with the declaration types it returns.
2. Every function it calls, followed to the end, each as `path#name`, and for each whether it holds the subject's data, builds a declaration, or belongs to which compiler.
3. Where a value is computed instead, the compiler operation that now computes it.

Write the statement only when every point holds. When the function still computes, remove the calculation first, then write the statement. While it cannot be removed, write no statement, so the function stays missing.

## A statement document

One document per function, at `packages/<package>/predicate/<path under src without .ts>/<accessor>.md`. For `AutoMovieArchetype.prototype.site` in `packages/archetypes/src/core/AutoMovieArchetype.ts`, that is `packages/archetypes/predicate/core/AutoMovieArchetype/AutoMovieArchetype.prototype.site.md`.

```md
# src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.site

## @evidence ../../../src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.site

The statement, in English.
```

- The H1 is the function's address from its package root, as `pnpm exec evidence list` prints it under its declaring file.
- The `@evidence` heading cites the same function, relative to the document. Cite nothing else.
- Write each statement from the function's own implementation. Copy no text from another statement, and generate none.

Write no statement or tag in source code, and no `@evidenceExclude`. When you delete or rename a function, delete or move its document in the same change.

## Commands

Run `pnpm predicate` from the repository root. Run individual Evidence commands inside either package with `pnpm exec evidence`.

| Command | Purpose |
| --- | --- |
| `pnpm predicate` | The gate: the checker's report, then the statement policy. Only exit code 0 counts as complete |
| `pnpm exec evidence list` | Every enrolled function with its addresses |
| `pnpm exec evidence inspect '<address>'` | One function and its statements |
| `pnpm exec evidence check --only <file or address>` | The checker's report for one file or function, once at least one statement document exists |

Until the first document exists, the checker reports `evidence-files-empty` and the analysis is incomplete.

## What the gate proves

The checker refuses:

- a function without a statement, and a function with two;
- an exclusion;
- a document whose H1 names no enrolled function.

`pnpm predicate` also refuses what the checker accepts:

- a statement in source code;
- a statement that cites another function than its H1;
- a document with several functions or several statements;
- one text in two statements;
- an enrolled function that its package entry does not export.

Neither judges whether a statement is true. After changing a function or helper, review again the statement of every public function that reaches it.

A function-typed interface member, such as `AutoMovieArchetypeVessel.IProducers.bowl`, is enrolled by its signature. State the getter of `PRODUCERS` or the object that implements it, and review the statement again after changing that implementation.
