---
name: garments
description: Declares garments and checks their cut, material response, fit and dressing.
---

# Garments

Declare the cut and its requirements here. Compiler services own the rest. `@automovie/human` owns wearer measurements, pattern drafting, fitting and layer order checks. `@automovie/physics` integrates the cloth. `@automovie/kinematics` orchestrates its deformation over time. Use the technical checks below to assess those services through the SDK.

| Task | Read |
| --- | --- |
| Write a garment or find the cloth service it needs | [Write a garment](garment.md) |
| Check the draft, sizing and seam correspondence | [Pattern](pattern.md) |
| Check the material mapping and fabric response | [Material](material.md) |
| Check placement, coverage, contact, support and retention | [Fit](fit.md) |
| Specify supports and assess a change of wearer | [Dressing](dressing.md) |
