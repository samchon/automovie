---
name: verification
description: Checks compiler results, dependency tracking and cost through public requests.
---

# Compiler verification

Prove each dependency and reuse rule with [unit tests at its owner](../../../../../.agents/skills/development/testing/unit.md#work-count-guards). Use small queries whose inputs, outputs and execution counts are known independently of any motion or model library.

Compare a request after an edit with a fresh request for the same inputs. Establish the expected behavior independently. Two paths through the same faulty calculation can agree.

| Change | What must hold |
| --- | --- |
| Package import alone | No family query registers and no heavy domain table initializes until a family is requested. |
| A model or motion request | Unrequested families, such as film, neither register queries nor execute work. |
| An unused branch changes | The selected result and its findings stay fixed. The unused calculation stays idle. |
| A missing reference becomes available | The old refusal expires even if no previously resolved object changed. |
| A different source yields the same answer | Later edits follow the new source. Equal geometry alone cannot justify reusing a finding. |
| A reader survives an edit or eviction | It still describes its original revision. A fresh reader sees the accepted revision. |
| A request narrows its interval | The overlap agrees on values, events and boundary ownership under the same obligations. |

Trace the public call to the calculation before claiming an optimization applies. Measure import cost separately from first-request, repeat and edit costs. Count executed work to establish that a calculation disappeared. Use [measurement](../../../../../.agents/skills/optimization/measurement.md) to establish the effect on time and memory. Report the workloads and outcomes each claim covers.
