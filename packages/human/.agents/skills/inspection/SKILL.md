---
name: inspection
description: Judges the face and figure together and traces defects through construction, pose and appearance.
---

# Inspection

## First impressions

Start with a [screening](../../../../../.agents/skills/visual-debugging/capture.md#screening) in **unclothed, hairless matte grey clay**. For each adult, look at a neutral portrait without hair and the same unclothed person from head to toe (the closed-manifold body has no genitals or nipples). Include front, back, both profiles and oblique views. Keep the scale fixed across angles of each subject and framing.

**Strict minor-image ban (0 images):** Never render or capture visual images of minors (enforced by `HUMAN_CAPTURE_ADULT_AGE`). Verify minors strictly through numeric and geometric checks.

Judge whether the face and body look natural together before inspecting details. Follow the silhouette from head through neck, shoulders, trunk, hips and limbs. Look for abrupt changes of slope, missing contours and folds without an anatomical cause.

## Views

For [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md), keep the reference person and every affected adult who showed a defect. Cover contrasting ages, sexes, builds and proportions, including at least one person used in no fit. Check nominal inputs and each boundary of the supported range. Exercise both supplied and inferred values when a law uses either.

Inspect the unclothed, hairless adult figure in matte grey clay across all required angles and passes, and compare with clothing from the same angles when checking finished appearance or fit. Check the finished portrait and figure for the person's distinguishing features at rest and in motion. Inspect each changed region with its neighbors in every pass and mark below. Only a finished appearance needs `beauty` and `albedo`.

| Pass or mark | What it shows |
| --- | --- |
| `beauty`, `albedo` | The finished figure, and its color without light |
| `clay` | Form in matte grey |
| `normal` | Continuity of the surface and shading seams |
| `faces` | Turned faces |
| `outline` | Breaks of the silhouette and folds |
| `mask` | The owner of each triangle, one color per part, in `pnpm capture:shape` |
| `sketch` | 2D control polygons of the sections, in `pnpm capture:shape` |
| `sketch/point` | 3D points and poles that the loft curves pass through, in `pnpm capture:shape` |

| Region | Details to inspect up close and in context |
| --- | --- |
| Head | Follow the forehead, eye sockets, cheekbones and jaw into the neck. Inspect both ears and their roots |
| Eyes | Check both lid margins and corners against the globe, brows and lashes through gaze changes and blinks |
| Nose and mouth | Inspect the bridge, tip, wings, nostrils and the column between them from the front, in profile and from below. Follow the upper lip from the base of the nose and both lips through the corners to the chin at rest, with the mouth open and through speech |
| Trunk | Follow each breast into the chest wall and each armpit into the chest, shoulder and upper arm with the arms down and raised |
| Limbs | Inspect joints and skin folds with limbs raised and bent, hips seated, hands open and clenched, and feet seen from all sides including the soles |
| Hair | Inspect parting, crown, hairline, nape and ends on both a short and a long cut |

Add angles until every affected surface is visible. Before merge, inspect the full affected pose and expression matrices.

## Find what makes a fault

Draw the suspected part alone in clay, then with its neighbors, then the assembled skin. Use `pnpm capture:shape` for groups of parts and its `mask` pass to identify them. Add a missing group. Use `pnpm capture` for the person who showed the defect. Limit a trial of one cause to the affected region and its controls with `--at`.

At each delivered resolution, compare the same anatomical sections on the original curves, assembled skin, bound skin at rest and posed skin. Measure breadths, depths and lengths against the stated values even when the girths agree. Trace the first discrepancy through these checks.

| Observation | Causes to test |
| --- | --- |
| On the part alone | Resolved measurements and the [law](../construction/parameters.md#laws) of the part |
| Only with a neighbor | Profiles of both parts, their [join or cut](../construction/regions.md#seams) and the lining |
| Changes with mesh spacing | Thickness of the feature, sampling and [mesh transfer](../construction/preparation.md) |
| Only after binding or posing | [Weights and corrections](../construction/rig.md#skin-that-bends) |
| Only after restoring a skin | Compare [fresh and decoded preparations](../construction/preparation.md) |
| Only on the finished figure | Isolate each [skin or hair layer](../construction/appearance.md) and the renderer in turn |
