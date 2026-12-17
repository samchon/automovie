# Hold a generation

## Pin and release

Admit synchronously: acquire the generation and check its declared structure and budgets. Read resources only during preparation.

Acquire the generation once and release it exactly once, on refusal, disposal or completion. Release before returning the outcome. When the operation and the release both fail, report both, with the operation's failure as the cause.

## Borrowed buffers

A pinned source can reuse its sample buffers between reads. Charge retained streams to the capture budget before copying them. Copy each borrowed sample before the next read.

Verify with a source that overwrites one buffer across distinct samples. Every encoded key must keep its own value.

## Adapters

Forward source findings through every adapter without replacing them. Test the same rejected request directly and through each adapter. A revision error must not mask a binding or capacity failure.
