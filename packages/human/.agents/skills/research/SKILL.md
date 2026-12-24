---
name: research
description: Grounds anatomical formulas in evidence, classifies provenance and tracks formula maturity.
---

# Research

Establish the anatomical cause, owning builder and mathematical or geometric method before changing human geometry or adding a formula.

## Establishing the case

For a defect, establish the cause under [repair](../../../../../.agents/skills/development/repair.md#before-editing) and record the affected neighbouring regions.

For new anatomy, identify measurable controls and the surface or connection that can carry them.

## Basis and sources

When a measurement or frame comes from a reference, use a primary anthropometry or anatomy reference. Check its population, posture and units before transferring a relation.

Use licensed public geometry to observe and check form.

## Principled formulas and provenance

Classify every rule and parameter preset by its basis:

| Basis | Meaning |
| --- | --- |
| `Source` | Published measurement, equation or inspected open-source model. Cite its section, table, commit or DOI. |
| `Derived` | Follows from inputs or neighbouring surfaces by closed-form geometry with no free coefficient |
| `Own` | Measured in-house under a stated anatomical definition, with the measurement sweep recorded |
| `ESTIMATE` | Coefficient or preset value set by inspection or bounded trials when no primary source gives it. State its formula, role, bounds and limitation. |

Record the classification and calculation beside each formula and preset. An `Own` measurement of one body gives that body's parameters, never a relation between bodies.

Establish the relation an `ESTIMATE` coefficient belongs to before any [trial of its value](../../../../../.agents/skills/development/implementation.md#design-and-implementation). If no value within its bounds holds over the parameter ranges, replace the relation. Otherwise the coefficient stays in use with its recorded basis until a measurement replaces it. Firsthand visual verification judges each coefficient.

The recorded basis and that verification are all the evidence a Human law or calibration needs. Never refuse, remove or leave one unavailable for lack of a source. Replace one only when a measurement shows a better result or when it stores the values of one body.

## Formula maturity

Before adopting a formula, check its assumptions, derivation and range under [evidence](../../../../../.agents/skills/development/foreign-source.md#evidence). Use an open-source implementation and its tests as a check where one exists.

Bound extrema over feasible inputs under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval) before claiming clearance or fit.

## Missing observations

Keep each observation with its protocol and source. Leave unobserved sites absent from the input. The compiler may infer a missing value from a declared prior and a supported relation. Label the inference with its basis. A preset cannot silently mirror a measurement or fill a missing site.

A population correlation can guide a missing dimension. Require independent anatomical or geometric evidence to reject a measured combination.

Carry measurement error and prediction uncertainty separately. Preserve dependencies between estimates when propagating ranges.

## Removing failed trials

Remove a trial path when a measurement shows that it degrades the result or unaffected regions, or that a measured replacement is better. Leave no dead trial code in source.
