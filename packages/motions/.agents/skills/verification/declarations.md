# Check a declaration

Trace each input through aliases, helpers, tables, nested calls, registrations, callbacks and fallbacks to the returned declaration and its actual consumers. Report unverified paths. Check [builder calls](../action-design/principle.md#source-layout), [declaration limits](../action-design/principle.md#what-a-template-or-primitive-never-holds) and [hidden calculations](../action-design/principle.md#recognize-a-hidden-calculation) throughout.

Compare grouped and separate inputs. Verify the order, references and identity of each draw, including independent draws with identical settings. Check the consuming action's [performance](performance.md) and [variation](variation.md) through the public SDK.

Change one target, contact, freedom or instant. Verify that only the fields expressing that choice change.

Check out-of-range values and unresolved references separately wherever the input type permits them. Verify that the returned declaration preserves each input unchanged and the compiler identifies the fault.

Substitute another body the declaration accepts. Require the same outcome without changing any numbers.
