---
name: stages
description: Expresses operations as data, prepared readers and cheaper reads.
---

# Stages

## Operations as data

Describe each authored operation by a discriminated union with its intent, parameters and references. The compiler plans and executes it. Keep solver steps, optimization decisions, callbacks and caches out of the AST.

Refer to an earlier result by its declared slot, and let each caller name the outputs it requests. State which effects, such as events, still run when their result is not requested.

Represent an external observation as a typed input. State when the compiler reads it and distinguish a live observation from data bound once at preparation. Keep I/O with the host.

## Edits

The submission contract carries the entry identity and its complete declaration set. The compiler owns field comparisons, removal, ordering, revisions, durability, archive validity and reuse. Keep internal setters and cache keys out of the authoring surface. Specify which committed snapshot a request reads and how a failed submission preserves the previous one.

## Prepared readers

Give each sample its own result type, including a refusal where a sample can fail.

Declare on the reader:

- the interval it covers and what it returns outside it, such as the nearest endpoint;
- its response to a non-finite parameter;
- which immutable snapshot it holds and who owns writable buffers;
- how that snapshot remains readable after a later preparation is refused.

## Cheaper reads

Add a member that saves a consumer work only when a consumer uses it, and state its equivalence to the plain read.

- A batch read takes the whole set of sites and shares their common work. Each element equals the corresponding single read.
- An interval certificate can prove that a prop stays at rest. Without a proof, the compiler must supply the required reads or report that the request is unresolved. Expose the resulting read plan to the consumer so it never guesses a sampling schedule.
