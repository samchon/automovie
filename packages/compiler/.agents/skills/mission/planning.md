# Context-driven planning

Eliminate unnecessary passes before optimizing the calculations inside them. For every action, use `prepare` to build the movement curves and lookup indexes once. Limit `time` to locating and evaluating prepared segments.

## Select the work

1. Work backward from each requested value, required check and observable effect. Identify the bodies, coordinates and intervals each needs before constructing engine inputs.
2. Fold constants, share common expressions and retain prescribed motion as known curves. Discard unused passes and their input preparation even on a cold request.
3. Compile authored poses, cues and paths into curves. Follow moving targets by reference and preserve world pose at changes of anchor. Retain incoming placement for axes-only changes. Use direct geometry or pose fitting for unmet targets.
4. Exclude gravity, mass, volume, automatic collision, equilibrium and simulation before preparing any inputs. Never dispatch a simulator on a miss, through a provider or from an archive. Return unsupported findings with the usable motion.
5. Reuse prepared curves and valid proofs across consumers. After edits, recompute only what the changed dependencies affect. Keep optional audits separate from playback preparation and preserve mandatory checks, tolerances and ordered findings.

## Trace dependencies

Trace [demand](../../../../../.agents/skills/optimization/work.md#demand) through the whole declaration and request context before [registering families](registration.md) or preparing solver inputs.

- Propagate required fields, intervals, checks and effects through query dependencies, including beyond requested bodies and intervals when validation, contacts or reports need them.
- Skip unrequested products, reports and drawing measurements unless another output, effect or check needs them.
- Distinguish unsupported operations from completed queries.

[Verify what runs on first use and after edits](../verification/SKILL.md).
