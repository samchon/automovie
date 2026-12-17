---
name: contracts
description: Designs shared type contracts that state their domain, stages and findings.
---

# Contracts

A contract is the only place a producer and its consumers meet. Write it so a consumer can use the type correctly without reading any implementation, and so a producer cannot satisfy it while meaning something else.

| Task | Read |
| --- | --- |
| Give a quantity its unit, frame, clock and identity | [Domains](domains.md) |
| Separate inspectable operations, prepared readers and live inputs | [Stages](stages.md) |
| Report a refusal an author can act on | [Findings](findings.md) |
