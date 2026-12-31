# Authored operations

Describe an operation's intent, parameters and references as plain data the compiler can inspect. Reserve derived fields for compiler results.

Add force or material inputs only for effects or checks the declaration requires.

Keep solver steps, optimization choices, callbacks, stores and engine workarounds out of authored declarations.

Reuse an existing declaration when it expresses the intent; if the engine lacks the law, keep that intent and report the [unsupported request](../findings/causes.md) as a typed finding. [Trace any new or changed field](../domains/verification.md) through its owning engine and consumers.
