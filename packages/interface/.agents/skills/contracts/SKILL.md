---
name: contracts
description: Designs shared type contracts that state their domain, stages and findings.
---

# Contracts

A contract is the only place a producer and its consumers meet. Write it so a consumer can use the type correctly without reading any implementation, and so a producer cannot satisfy it while meaning something else.

| Task | Read |
| --- | --- |
| Give a value its unit, frame, clock, missing-value meaning and identity | [Domains](domains.md) |
| Separate inspectable operations, prepared readers and live inputs, or add a cheaper read | [Stages](stages.md) |
| Report a refusal an author can act on, its cause or the strength of a verdict | [Findings](findings.md) |
