# Compare execution plans

## Expose the work

Check a primitive or template:

- Read its imports and those of its helpers. They may import only types, other primitives, the compiler's entry points and the action's data.
- Build its declaration with a context whose body, pose, entity and target readers throw. The build must finish.
- Change one target, contact, freedom or instant. Only the declared values that state or name it may change.
- Replace each `prepared`, `summary`, `actionPlan` and `gestureBind` entry and each function in the declaration with the operation that produces its value. Replace an `opaque` read too unless it observes state outside the motion.

Check an operation of the compiler:

- Declare it twice with equal inputs where its result may be shared. Its service must run once.
- Leave its output unrequested. A service without effects must not run.
- Change a value the operation does not list as an input. Its result must stay the same.

## Inspect the decision

Require identical [plan text](../../../src/internal/motion-compiler/trace/dumpMotionPlan.ts) for identical declarations. Change one declaration and inspect the diff. Locate the affected definitions, operands, binding stages, demand and effect order. A shared definition must appear once with distinct calls.

## Count actual work

Trace execution order by source occurrence, iteration, revision and attempt. Distinguish placement, retry and settlement. Distinguish a skipped search from a reused result. Attribute shared work to its producer. Count each publication separately.

## Challenge settlement

Permute participant placement order and compare the agreed clocks. Force a failed retry and verify that every role still reads the previous agreement.
