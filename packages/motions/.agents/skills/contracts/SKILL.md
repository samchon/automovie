---
name: contracts
description: Tests declared motion outcomes and records the evidence.
---

# Motion contracts

Check [primitives](primitives.md) and [templates](templates.md) through independent effects at named moments. Read outcomes and misses from the compiler report at the staging tolerance. Never compute expected values in the test or require zero error. Supply specific bodies only as test inputs.

In this repository, answer each clause under its public function in `predicate/` with a separate H2. End with `- satisfied: true` only after verifying the whole path. Otherwise locate the gap, name the repair and write `- satisfied: false`. Use `pnpm evidence` to find open sections. Check truth against source and fix the implementation.
