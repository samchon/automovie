# Choosing geometry by part and connection

How can an LLM describe a precise object that combines flat panels, curved shells, moving parts and soft volumes? Start with the edits and movements the object must support. Give the LLM named parts, dimensions and relationships to specify. Let geometry routines derive locations, shared boundaries and mesh samples from those inputs.

## What the spheres control

A sphere in a blockout can stand for the entire head while the artist checks proportions. Sculpting can then change the surface directly. Moving the original sphere later changes the sculpture only if the authoring system retained a dependency between them.

In a metaball editor, the primitives remain controls. [Blender's density calculation](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L310) adds contributions at each sample. A threshold defines the surface. Nearby masses can merge, which makes this representation useful for a continuous volume and risky for narrow gaps between fingers or panels.

[Shen and Thalmann](https://infoscience.epfl.ch/server/api/core/bitstreams/b84fd5c5-28d9-4862-bc79-5aeb3c2e2398/content#page=2) describe an interactive editor with joint-relative ellipsoids whose position, orientation, size and weight can change. In the [human body example](https://infoscience.epfl.ch/server/api/core/bitstreams/6bfdf57c-2b7b-4b6b-a154-bdc7e39be217/content#page=5), rays sample the combined field in section planes. The samples control B-spline patches on limbs, pelvis, trunk and neck. This gives a concrete interface between volumes and section-based modeling. The paper treats facial animation separately.

[Muraki's Figure 6](https://www.cs.jhu.edu/~misha/Fall13b/Papers/Muraki91.pdf#page=6) fits progressively more blobs to measured facial range data. The figure demonstrates surface reconstruction. It leaves eyelid closure, lip separation and expression transfer unverified. A face slider can also control a stored deformation. MakeHuman names [nose translation and scale targets](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/modifiers/modeling_modifiers.json#L97) and its [modifier code](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/apps/humanmodifier.py) assigns target weights.

AutoMovie's [shape updates](../../packages/human/src/internal/parametric-shape/IHumanShapeScatter.ts) address vertices by master index. Extracting a new mesh from a field can change vertex identity even when the silhouette barely changes. A field used to guide a [conic loft](../../.agents/skills/3d-modeling/crafting/lofting.md) would need a unique boundary hit per ray, stable feature correspondence across sections and separate treatment of folds. A closed mouth with two touching lips still needs two independently movable surfaces. The current [construction guide](../../.agents/skills/3d-modeling/crafting/construction.md) reserves implicit surfaces for static blended masses. No comparison here establishes a speedup or selects a new human generator.

## What an LLM can specify

[ShapeCraft](https://proceedings.neurips.cc/paper_files/paper/2025/hash/5e2217482fa75556f1970be809acd3f8-Abstract-Conference.html) decomposes a prompt into a hierarchy of procedural modeling tasks. One way to apply that idea is to distinguish the assembly, the operation that forms each part and the connection that must survive an edit. The examples below propose ways to extend the linked owners.

| Object and existing owner | Shape operations | Relationship to preserve |
| --- | --- | --- |
| [Desk or table](../../packages/archetypes/src/internal/table-geometry/createTableArchetype.ts) | Extrude the top outline, round exposed edges and sweep a handle profile along a bent path. | Anchor legs by edge inset. Attach a handle to the drawer front so it follows the slide. Keep the drawer clear of both legs throughout travel. |
| [Platform bed](../../packages/archetypes/src/internal/bed-geometry/createPlatformBedArchetype.ts) | Size the base from the mattress footprint. Loft a cushion through sections and sweep piping along its seam. | Share the mattress support plane. Keep cushions separate where the bedding must move or compress. |
| House with a [furnished bedroom](../../packages/archetypes/src/internal/room-furnishing/createBedroomKit.ts) | Extrude a floor plan, cut openings, sweep trim and repeat one window assembly. | A single opening locates the frame, jamb and hinge. Reserve the door swing and the [room's access clearances](../../.agents/skills/3d-modeling/environments.md#clearance) when placing furniture. |
| [Car](../../packages/archetypes/src/internal/road-vehicle-geometry/createCarArchetype.ts) | Loft the shell through guided sections, revolve tire profiles and repeat wheel assemblies. | Axle frames locate wheels and guide arches. Derive adjacent panel edges from a shared curve with a gap. Rotate a door about its own hinge. |

[Blender's Curve to Mesh](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/nodes/geometry/nodes/node_geo_curve_to_mesh.cc) illustrates the sweep used in these examples. It takes a path and profile and optionally caps the ends. A loft adds control over how the section changes along the path.

For a desk width edit, the author could specify a 1.4 m top, 60 mm leg center insets and a centered 450 mm drawer. The leg centers sit 640 mm either side of the centerline. Widening the top to 1.6 m moves each leg out 100 mm while the drawer width stays fixed. Scaling the entire mesh would also enlarge the drawer. This distinction tells the author which quantities belong in the prompt and which follow from the [assembly relationships](../../.agents/skills/3d-modeling/modularization.md).

Budget detail by the nearest intended view. Preserve moving clearances and contact features even when their visible detail is small. Use surface relief for a shallow decorative groove and separate geometry for a gap that opens. Vary tessellation independently of pivots, attachments and measured dimensions.
