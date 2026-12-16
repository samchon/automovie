---
name: compiler
description: Splits a motion law into commands and verifies what each binding executes.
---

# Motion compiler

## Choose command boundaries

Split where a caller can stop, a branch can skip work or an edit can preserve an earlier result. Keep mutually dependent constraints in one solve.

Consider a ball in flight. A camera can follow the launch without predicting contact. A sound cue needs the impact time. A rebound also needs the material.

In an `AutoMovieMotionFactory` scope, pass each `solve` result directly to the next law. Use `define(impact)` for the cue or `define(impact, rebound)` for both. Keeping impact internal to a single bounce calculation would force the cue to read the material.

## Add a law

1. Describe the operation in `IAutoMovieMotionLaw`. In the factory, distinguish a named input supplied at binding from a slot produced by an earlier command. Reject a slot from another scope.
2. In `motionSignature`, classify each input by when it can change. Mark an observable effect separately from a result that can refuse. An unused fallible calculation need not run.
3. Check `lowerMotionBlock` with a nested call requesting one output. Its port indexes the callee's output list. Follow that entry to the command slot. Retain mandatory effects and add subscribed events only for an observer.
4. In `executeMotionBlock`, dispatch to the domain solver. Inspect upstream results before reading conditional inputs. A miss skips the bounce. A refusal preserves the original cause.

## Prove the dependency boundary

Compile the definition once with `AutoMovieMotionCompiler.compile`. Call `plan.bind` for each edit and count reads at the inputs. Inspect both the binding and each requested outcome. A valid impact can coexist with a refused rebound.

| Change | Expected work |
| --- | --- |
| Request launch alone | Validate all declarations. Read neither plane nor material. |
| Change restitution after a hit | Recompute the rebound only. |
| Move the plane | Retain launch. Recompute impact and any resulting rebound. |
| Repeat a call | Share equivalent pure work. Keep each occurrence's events. |

Compare each edit with a fresh bind. Change the input revision behind the same reader. Reject an edit, then revisit the last accepted inputs to detect stale or partially published results.
