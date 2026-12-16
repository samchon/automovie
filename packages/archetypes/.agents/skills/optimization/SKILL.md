---
name: optimization
description: Minimizes construction work across requests and edits at equal quality.
---

# Construction optimization

Use one construction law for editing and delivery. Stop as soon as the answer is known and no remaining operation can change it.

## Plan before building

Trace requested results and mandatory checks back to their inputs. Compute each shared prerequisite once when its inputs and branch are known. Preserve the order of observable reads and refusals.

Separate local shape from placement. Moving a rigid part changes its occupied space while preserving its local geometry.

## Edit incrementally

Propagate invalidation forward from changed inputs. Rebuild only the invalid results reachable backward from the current request.

Keep provisional results separate until the edit succeeds. A failed edit must leave the last valid model usable.

## Verify the saving

Compare edited results and refusals with fresh construction at identical detail and precision.

Judge reuse over the caller's whole workload. Include preparation, copying and retained memory. A saving over repeated edits may disappear on a single build.
