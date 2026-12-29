# Authored operations

Describe an operation's intent, parameters and references as plain data the compiler can inspect. Reserve derived fields for compiler results.

Add force or material inputs only for effects or checks the declaration requires.

Keep solver steps, optimization choices, callbacks, stores and engine workarounds out of authored declarations.

Declare the intended capability even when the engine lacks a required law. Report the [unsupported request](../findings/causes.md) as a typed finding.
