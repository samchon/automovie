# Shape hints

Start with the existing geometry. Choose a technique by what must hold. See [3D models](models.md#shape-techniques) for implementations.

| Technique | What must hold |
| --- | --- |
| [Geometry condition](#geometry-condition) | The layout and proportions, while detail is added |
| [Texture on the given mesh](#texture-on-the-given-mesh) | Exact geometry while adding appearance |
| [Refinement of the given mesh](#refinement-of-the-given-mesh) | The silhouette, while surface detail is added |
| [Views rendered from the shape](#views-rendered-from-the-shape) | The layout, when no model takes a shape |
| [Pose condition and rigging onto the given skeleton](#bodies) | A body's skeleton |

## Geometry condition

Supply appearance separately where required. Where the model adds noise to the condition, use its strength setting to control adherence.

## Texture on the given mesh

Texture the mesh from a prompt or a reference image once the shape is final. On a coarse form a texturing model only paints the primitives.

## Refinement of the given mesh

Give a refiner a reference image and a mesh already near the final shape, far finer than a few primitives.

## Views rendered from the shape

Render depth or normals from fixed cameras. Restyle under depth control with shared references, then use a multiview model or reproject onto the shape. Generate views together or pass earlier views as context. This [image guidance](image-hints.md#several-views) preserves shape loosely.

## Bodies

Condition the pose on the skeleton's joint positions when the model's pose condition was made for that anatomy. Otherwise generate the body in its rest pose under [image hints](image-hints.md#pose). Use a service that accepts the target skeleton or a model that predicts weights for it. Bind the result to those exact joints under [Rigging](../rigging.md).
