---
name: inspection
description: Judges the face and figure together and traces defects through construction, pose and appearance.
---

# Inspection

## First impressions

Check each person's age before rendering or capturing any view. Never render photorealistic nudity.

Inspect minors in age-appropriate opaque sportswear. Before drawing, verify that it covers the torso and legs throughout every pose, including intermediate frames, portraits, isolated parts and all diagnostic passes and marks. If age or coverage is unknown, or any pass would expose a covered surface, stop before drawing and [restore the instrument](../../../../../.agents/skills/visual-debugging/capture.md#restoring-the-instrument). Resume inspection once coverage is verified.

Start with a [screening](../../../../../.agents/skills/visual-debugging/capture.md#screening) in matte grey clay without hair. Only adults appear without clothes. The body is a closed surface without genitals or nipples. For each person, look at a neutral portrait and at the whole figure from head to toe. Include front, back, both profiles and oblique views. Keep the scale fixed across angles of each subject and framing.

Judge whether the face and body look natural together before inspecting details. Follow the silhouette from head through neck, shoulders, trunk, hips and limbs. Look for abrupt changes of slope, missing contours and folds without an anatomical cause.

## Views

For [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md), keep the reference person and every person who showed a defect. Cover contrasting ages, sexes, builds and proportions, including at least one person used in no fit. Check nominal inputs and each boundary of the supported range. Exercise both supplied and inferred values when a law uses either.

Inspect the same clay figure from every required angle and in every required pass. Compare the finished appearance or fit from the same angles. Check the finished portrait and figure for the person's distinguishing features at rest and in motion. Inspect each changed region with its neighbors in every pass and mark below. Only a finished appearance needs `beauty` and `albedo`.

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

Add angles until every affected visible surface can be judged. Measure surfaces under sportswear geometrically while keeping them covered. Before merge, inspect the full affected pose and expression matrices.

## Find what makes a fault

For adults, draw the suspected part alone in clay, then with its neighbors, then the assembled skin. For minors, keep the sportswear in every view and isolate covered parts only in the measurements. Use `pnpm capture:shape` for groups of parts and its `mask` pass to identify them. Add a missing group. Use `pnpm capture` for the person who showed the defect. Limit a trial of one cause to the affected region and its controls with `--at`.

At each delivered resolution, compare the same anatomical sections on the original curves, assembled skin, bound skin at rest and posed skin. Measure breadths, depths and lengths against the stated values even when the girths agree. Trace the first discrepancy through these checks.

| Observation | Causes to test |
| --- | --- |
| On the part alone | Resolved measurements and the [law](../construction/parameters.md#laws) of the part |
| Only with a neighbor | Profiles of both parts, their [join or cut](../construction/regions.md#seams) and the lining |
| Changes with mesh spacing | Thickness of the feature, sampling and [mesh transfer](../construction/preparation.md) |
| Only after binding or posing | [Weights and corrections](../construction/rig.md#skin-that-bends) |
| Only after restoring a skin | Compare [fresh and decoded preparations](../construction/preparation.md) |
| Only on the finished figure | Isolate each [skin or hair layer](../construction/appearance.md) and the renderer in turn |
