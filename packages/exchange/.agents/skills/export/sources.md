# Hold a generation

## Pin and release

Acquire the generation and request synchronous admission of its structure and budgets through the compiler. Read resources only during preparation.

Acquire the generation once and release it exactly once. A successful admission or preparation passes the held generation to its result. Release it on refusal, disposal or a completed write, before returning that outcome.

A failed release never replaces the outcome. Append it to a refusal's findings or report it beside the files of a completed delivery. When the operation throws, throw both errors together with the operation's error as the cause.

## Borrowed buffers

A pinned source can reuse its sample buffers between reads. Reserve retained streams against the compiler's capture budget before copying them. Copy each borrowed sample before the next read.

Verify with a source that overwrites one buffer across distinct samples. Every encoded key must keep its own value.

## Adapters

Forward source findings through every adapter without replacing them. Test the same rejected request directly and through each adapter. A revision error must not mask a binding or capacity failure.
