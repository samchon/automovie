---
name: inspection
description: Draws the figure whole and region by region, and tells which part, join, mesh or layer makes a fault.
---

# Inspection

Inspect and correct the figure in [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md).

## Views

- Draw the whole figure from front, back and both sides, bare and dressed.
- Draw close-ups of eyes, nose with its nostrils from below, mouth, ears, hands, feet with their soles, joints and skin folds from every angle that shows them.
- Draw movement views of raised and bent limbs, a seated hip, a fist, a blink, an open mouth and speech.
- Draw hair parting, crown, hairline, nape and ends on both a short and a long cut.
- Inspect changed regions across `beauty`, `albedo`, `clay`, `normal`, `faces` and `outline` passes so lighting hides no shading, winding, seam or silhouette defect.

Cover nominal inputs, each boundary of the supported range and at least one person whom no coefficient was fitted to. Before merge, draw the full affected pose or expression matrix.

## Find what makes a fault

Draw the suspected part alone in clay, then with its neighbors, then the assembled skin. `pnpm capture:shape` meshes groups of parts, and its `mask` pass colors each part. Add a group when the one you need is missing. Draw other people through `pnpm capture`, and for a trial of a cause only the affected region with `--at` selectors.

| Where the fault shows | What makes it |
| --- | --- |
| On the part alone | The [law](../construction/parameters.md#laws) of that part |
| Only with a neighbor | The [join](../construction/regions.md#seams), or a mark of either part beneath it |
| Gone with finer cells | The mesh |
| Only on the posed skin | The [binding or its correction](../construction/rig.md#skin-that-bends) |
| Only on the finished figure | A layer of [skin or hair](../construction/appearance.md), or the renderer. Switch each off once |

Beside the pictures, read the open edges of the skin and its crossings with itself, which light can hide. Read breadths, depths and lengths on the drawn skin against the stated ones, because a girth that a solver enforces proves nothing about the form.
