---
name: research
description: Grounds anatomical formulas in evidence, classifies provenance and tracks formula maturity.
---

# Research

Establish the anatomical cause, owning builder and mathematical or geometric method before changing human geometry or adding a formula.

## Establishing the case

For a defect, reproduce the first failed invariant or visible symptom. Record inputs, contributing factors and affected neighbours in the [working record](../../../../../.agents/skills/development/workflow.md#working-record).

For new anatomy, identify measurable controls and the surface or connection that can carry them.

## Basis and sources

Use primary anthropometry and anatomy references for measurements and frames. Check the population, posture and units before transferring a relation.

Use licensed public geometry (such as pinned HM08) to observe and check form. Measurements from an experimental specimen never establish universal acceptance.

## Principled formulas and provenance

Classify every rule and parameter preset by its basis:

| Basis | Meaning |
| --- | --- |
| `Source` | Published measurement, equation or inspected open-source model; cite section, table, commit or DOI |
| `Derived` | Follows from inputs or neighbouring surfaces by closed-form geometry with no free coefficient |
| `Own` | Measured in-house under a stated anatomical definition, with the measurement sweep recorded |
| `ESTIMATE` | Engineering or geometric parameter chosen from inspection or bounded trials when no primary source gives the value; state its formula, role, bounds and limitation |

Record the classification and calculation beside each formula and preset. Give an `Own` coefficient a recorded measurement. An `ESTIMATE` coefficient stays in use with its recorded basis until a measurement replaces it. Firsthand visual verification judges each coefficient.

## Formula maturity

A measured calibration coefficient may enter a general law when its derivation and measurement sweep are recorded.

Before adopting a formula, check its assumptions, derivation and range under [evidence](../../../../../.agents/skills/project/SKILL.md#evidence). Use an open-source implementation and its tests as a check where one exists. Record the derivation and the measured sweep.

Bound extrema over feasible inputs under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval) before claiming clearance or fit.

## Missing observations

Keep each observation with its protocol and source. Leave unobserved sites absent from the input. The compiler may infer a missing value from a declared prior and a supported relation. Label the inference with its basis. A preset cannot silently mirror a measurement or fill a missing site.

A population correlation can guide a missing dimension. Require independent anatomical or geometric evidence to reject a measured combination.

Carry measurement error and prediction uncertainty separately. Preserve dependencies between estimates when propagating ranges.

## Removing failed trials

Remove a trial path or special case when a measurement shows that it degrades the result or unaffected regions, or that a measured replacement is better. Leave no superseded fallback branch or dead trial code in source.
