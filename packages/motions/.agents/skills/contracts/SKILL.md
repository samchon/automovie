---
name: contracts
description: Tests declared motion outcomes.
---

Check [primitives](primitives.md) and [templates](templates.md) against independent expectations at named moments. Read outcomes and misses from the compiler report. Use staging tolerance for approximate outcomes. Require exact declared events, order and seeded replay. Never calculate expectations in tests. Reserve specific bodies for test inputs.

In this repository's `predicate/`, give each clause an H2 under its public function. Find open sections with `pnpm evidence`. Verify the whole call path before ending with `- satisfied: true`. Otherwise name the gap, location and repair before `- satisfied: false`. Fix the implementation.
