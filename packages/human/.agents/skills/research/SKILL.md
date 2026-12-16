---
name: research
description: Grounds anatomical formulas in evidence, classifies provenance and tracks formula maturity.
---

# Research

Establish the anatomical cause, owning builder and mathematical or geometric method before changing human geometry or adding a formula.

## Establishing the case

For a defect, reproduce it first and record the input, first failed invariant or visual symptom, contributing factors and affected neighbours. For a new capability, identify the target anatomy, measurable inputs and existing surface or connection operator that can carry it.

## Basis and sources

Prefer primary anthropometric and anatomical literature (ISO 8559-1, ISO 7250-1, ANSUR II, Farkas, ISB and published ocular or surface biometry) and maintained geometric algorithms (such as OpenCASCADE, CGAL and MPFB2/HM08). Check each source's population, posture, units, coordinate frame and numerical assumptions before transferring an equation or ratio.

Use licensed public geometry (such as pinned HM08) to observe and check form. Measurements from an experimental specimen inform observations and pure parameter presets, never universal acceptance.

## Principled formulas and provenance

Classify every rule and parameter preset honestly by its basis:

| Basis | Meaning |
| --- | --- |
| `Source` | Published measurement, equation or inspected open-source model; cite section, table, commit or DOI |
| `Derived` | Follows from inputs or neighbouring surfaces by closed-form geometry with no free coefficient |
| `Own` | Measured on one experimental specimen under a stated anatomical definition; provisional until multi-subject calibration replaces it |
| `ESTIMATE` | Engineering or geometric parameter chosen from inspection or bounded trials when no primary source gives the value; state its formula, role, bounds and limitation |

Record this classification and calculation directly in code comments beside each formula and parameter preset. Even when a milestone targets passing one experimental specimen first, formulate every generation rule on a coherent scientific, mathematical, anatomical or algorithmic model so successor agents can inspect, refine and generalize it. A better-looking screenshot or an opaque tuning constant is not a valid basis for a formula.

## Formula maturity

Many current parameter-based formulas and specimen priors in `packages/human` are immature and provisional. Most existing coefficients carry `Own` or `ESTIMATE` status because they were calibrated against a single experimental specimen rather than population biomechanics or multi-subject anatomical imaging.

Treat existing formulas and parameter presets as replaceable starting points rather than established ground truth. Before extending a formula, audit its geometric or anatomical assumptions and single-specimen limits, keep unresolved approximations documented in code comments, and replace provisional heuristics with general anatomical or geometric models as evidence becomes available.

## Missing observations

Keep each observation with its protocol and source. Leave unobserved sites absent in the author input. Mark mirrored values, survey predictions and defaults as inferences in the resolved person. A population correlation can guide a missing dimension. Require separate anatomical or geometric evidence to reject a measured combination.

Carry measurement error and prediction uncertainty separately. Propagate their joint ranges through the construction, preserving dependencies between estimates from the same observations. Bound extrema over the feasible inputs before claiming a clearance or fit. Report an unknown bound when only samples or point estimates are available.

## Removing failed trials

Remove any trial path or special case that lacks a geometric or anatomical cause or degrades unaffected regions. Leave no superseded fallback branch or dead trial code in source.
