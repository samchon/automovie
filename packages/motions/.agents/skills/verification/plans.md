# Compare execution plans

## Expose the work

Check a primitive or template:

- Identify the distinct outcome and the case that requires it. Compare the result with the closest existing composition. Challenge redundant operations and options that change no observable behavior.
- Trace every helper. Shipped declarations may use interface types, declaration builders, other declarations and authored data. They must build without a compiler instance, database, world state or live reader.
- Apply the [arithmetic and ownership test](../action-design/principle.md#recognize-a-hidden-calculation) to expressions, including those with only authored operands.
- Change one target, contact, freedom or instant. Only the fields that express that choice may change. Resolve the declaration through the public SDK in the test and check the intended outcome independently.
- Inspect the returned tree for functions, prepared results and hidden context. Each derived value must have an owning compiler operation.

Check an operation of the compiler:

- Declare it twice with equal inputs where its result may be shared. Its service must run once.
- Leave its output unrequested. A service without effects must not run.
- Change a value the operation does not list as an input. Its result must stay the same.

## Inspect the decision

Compare the published plans for identical inputs. Change one declaration and trace the affected definitions, operands, binding stages, demand and effect order through compiler events. A shared definition must preserve the distinct calls that use it.

## Count actual work

Trace execution order by source occurrence, iteration, revision and attempt. Distinguish placement, retry and settlement. Distinguish a skipped search from a reused result. Attribute shared work to its producer. Count each publication separately.

## Challenge settlement

Permute participant placement order and compare the agreed clocks. Force a failed retry and verify that every role still reads the previous agreement.
