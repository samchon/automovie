---
name: 3d-modeling
description: Prepares a subject's form and attachments.
---

# 3D modeling

Prepare each subject's form and attachments from its production record.

## Default form

Use [entity work](../development/entities.md#coarse-first) for people and provided objects. Use a coarse form when the performance needs a subject with no provided model. For a diffusion hint, describe an unstaged subject in the generation prompt. A direct render stages every subject the picture needs.

| Read | To |
| --- | --- |
| [Environments](environments.md) | Build a place: a furnished room, a terrain or an outdoor set |
| [Coarse forms](coarse-forms.md) | Build a subject no package provides from a few primitives |
| [Modularization](modularization.md) | Define parts, groups, placements or shared boundaries |
| [Inspecting a form](inspection.md) | Inspect a form's measures, coverage or light |

If a coarse form reads poorly, check its scale, silhouette and arrangement before adding detail.

## Commissioned detail

For a [detail option](../development/entities.md#detail), choose the source and degree of detail [per part](crafting/construction.md#representation) within the commission. Work from the views, contacts and controls the asset must serve.

| Read | To |
| --- | --- |
| [Diffusion](diffusion/SKILL.md) | Generate the form with a diffusion model |
| [Crafting](crafting/SKILL.md) | Build, loft or reconstruct a form in code |
| [Sources](sources.md) | Find an existing mesh, material, environment map or motion clip |
| [Conditioning](conditioning.md) | Use a found or generated mesh, or vary it by parameter |
| [Rigging](rigging.md) | Add or change a skeleton, skin, attachment or deformation control |
| [Materials](materials.md) | Author surfaces, generated finishes and wear |
