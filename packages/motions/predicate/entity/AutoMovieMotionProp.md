# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureGeometry

## @evidence contracts/development/common.md#meaningful-documentation

The convex hull and its ordered sites use metres in the source model's frame.

## @evidence contracts/development/design.md#principled-representation

The command requires two or more sites. The Engine admits a positive-volume hull and distinct sites in its closed interior.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Both inputs go directly to the existing convex partition kernel. The command adds no second form for the same geometry.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFracture

## @evidence contracts/development/common.md#meaningful-documentation

The time is on the source plan's film clock. The cue's model origin supplies the world placement of the local geometry.

## @evidence contracts/development/design.md#principled-representation

Preparation admits a finite cue within the source plan's bounds and one fixed root link before evaluating geometry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The public entity plan already owns the prop pose and its clock. The fracture input reuses these without accepting a separate pose callback.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFracturePlacement

## @evidence contracts/development/common.md#meaningful-documentation

All local meshes use the world frame captured at the cue. Their order matches the input sites.

## @evidence contracts/development/design.md#principled-representation

Each Engine shard carries its site ordinal and has closed geometry in the shared local frame.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One transform places every shard in the source model frame. The Engine's shard representation already holds the mesh and its ordinal.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFracturePlan

## @evidence contracts/development/common.md#meaningful-documentation

The `fracture` cue assigns exact film seconds to the first replacement read. The captured placement holds after that cue.

## @evidence contracts/development/design.md#principled-representation

A null read before the cue leaves the intact source to its consumer. At and after the cue, the read contains the world placement and its shards.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The cue uses the existing entity instant. The reader returns the replacement only when it is visible.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

## @evidence contracts/development/common.md#meaningful-documentation

The command places the Engine's ordered local pieces at the authored film cue. It exposes cue, rigid-entity and geometry refusals during preparation.

## @evidence contracts/development/implementation.md#principled-implementation

The Engine partitions the admitted convex hull using its exact local bisectors. The command applies one shared rigid frame sampled at the cue, so it preserves volume, site order and local adjacency. The exact comparison assigns the cue to the replacement.

## @evidence contracts/development/implementation.md#efficient-algorithms

Convex partitioning dominates preparation. The source pose is read once after successful partitioning and the result keeps its frame and one array of shards. Each read compares the second to the cue and returns the prepared placement, without transforming geometry or sampling the source again.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureFall

## @evidence contracts/development/common.md#meaningful-documentation

The fracture holds the released pose and geometry. The end is on its film clock and the floor is a horizontal plane in world metres.

## @evidence contracts/development/design.md#principled-representation

Preparation requires a placed fracture and a forward finite interval. The fall and separation require clearance before closing. The settle action requires first contact by closing and admits initial touch.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prepared source supplies the pose, cue and meshes. The two additional inputs give the requested flight span and its floor.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureFallPlacement

## @evidence contracts/development/common.md#meaningful-documentation

The velocity is a world translation rate in metres per second for the placement shared by the existing meshes.

## @evidence contracts/development/design.md#principled-representation

Gravity imparts the same vertical displacement to every piece with fixed attitude. The meshes remain in their captured local frame.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The falling sample extends the existing fracture placement with one common velocity, retaining the source mesh array.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureFallPlan

## @evidence contracts/development/common.md#meaningful-documentation

The release and end are film seconds. A read returns no replacement before release and holds the closing pose after the end.

## @evidence contracts/development/design.md#principled-representation

The Engine flight reader keeps the incoming rate at the closing instant and zeros the rate on the held tail.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The release instant, end and sample place the existing pieces in time without a mesh or clip copy per piece.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence contracts/development/common.md#meaningful-documentation

The command starts at the captured fracture pose, drops the pieces vertically from rest and checks their clearance over the requested span. A caller can place a separate response at terminal floor contact.

## @evidence contracts/development/implementation.md#principled-implementation

Fixed orientation and equal displacement keep the smallest rotated vertex offset constant. Raising the floor by the negative of that offset makes the reference point's height equal the lowest vertex gap. The Engine tests this point's first contact over the half-open interval and admits contact exactly at its closing instant.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the source once, visits each shard vertex once and prepares one ballistic leg. A sample converts film seconds to elapsed seconds and returns the held or flying pose and the existing mesh array.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureSeparation

## @evidence contracts/development/common.md#meaningful-documentation

The inherited source, closing film second and level world floor define the scene. Each pair of X and Z rates is given in world metres per second and follows the fracture's site order.

## @evidence contracts/development/design.md#principled-representation

The input has only horizontal components because the pieces start with zero vertical rate. Preparation requires exactly one rate per placed shard. The Engine checks that each flight has a representable closing state.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The new field supplies the only part missing from the common fall request. The prepared fracture already owns the frame, cue and local meshes.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFracturePiecePlacement

## @evidence contracts/development/common.md#meaningful-documentation

The sample gives one shard's captured local mesh, its world rigid frame and its world translation rate in metres per second.

## @evidence contracts/development/design.md#principled-representation

The frame acts on the original local mesh. The shard retains its site ordinal and fixed attitude throughout flight and the closing hold.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One existing mesh record, one frame and one velocity suffice to place and continue the piece.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureSeparationPlan

## @evidence contracts/development/common.md#meaningful-documentation

The cue and the end are film seconds. Before the cue there is no replacement. At the end the pieces retain incoming rates, and later reads hold the closing placements at rest.

## @evidence contracts/development/design.md#principled-representation

All pieces use the same film clock and keep their order from the prepared fracture. The nullable sample preserves the intact-to-replacement boundary.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One interval and reader serve all of the independently placed pieces.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence contracts/development/common.md#meaningful-documentation

The staged pieces leave the same cue placement with individually authored horizontal rates, fixed attitudes and standard gravity. The checked support is a level floor. The author chooses velocities that separate the pieces.

## @evidence contracts/development/implementation.md#principled-implementation

Every piece begins with the same reference height and zero vertical rate. Its vertical curve is unchanged by either horizontal component, so the lowest rotated vertex among all the pieces supplies a single effective floor for the Engine's exact half-open plane query. It refuses overlap or contact before the closing second. Each Engine leg preserves its incoming state at that second and holds the last pose on later reads.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation captures the source once, measures the shared clearance across its vertices, prepares one leg per authored rate and certifies the floor once. Reading a sample converts film seconds once and samples each prepared leg, reusing the existing meshes.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureSettlePlan

## @evidence contracts/development/common.md#meaningful-documentation

The fracture cue, closing second and floor contacts use the film clock. Contacts and placed meshes both follow the order of the source sites.

## @evidence contracts/development/design.md#principled-representation

Each prepared piece has a first contact in the closed span. The reader shows the incoming vertical path before each contact and the fixed pose at rest from that contact onward. It returns null before fracture.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The plan reuses the named film instant and ordered piece placement. The contact cues let an author time a cut or sound without resampling the flight.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence contracts/development/common.md#meaningful-documentation

The staged pieces drop straight down from rest with fixed attitudes and standard gravity. Each holds its pose at its own first level-floor contact, with zero outgoing rate. Initial overlap and a missing contact by the closing second refuse preparation.

## @evidence contracts/development/implementation.md#principled-implementation

The minimum rotated vertex offset stays constant for each piece. Subtracting it from the floor height gives the reference point's contact height. The Engine certifies the first event of each such plane over the closed flight span. The displayed height stays at or above that plane, and the prepared floor pose and zero velocity own its contact cue and later reads.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the source once, scans each piece's vertices once, builds one shared ballistic leg and queries one floor per piece. A read samples the leg at most once, selects the flying or held state per piece and reuses the captured meshes. The contacts and held heights take one record per piece.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IVegetationHinge

## @evidence contracts/development/common.md#meaningful-documentation

The authored link supplies the hinge and the branch's rest direction along its +Y. The material and dimensions use the Engine beam contract.

## @evidence contracts/development/design.md#principled-representation

The link is in the rig's vocabulary. Preparation checks that it is an independent hinge and lets the Engine admit the beam's material after placing the beam at rest.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The input holds a link and the existing beam properties that the rig does not supply. The pivot and direction come from the rest frame.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IVegetationPose

## @evidence contracts/development/common.md#meaningful-documentation

The placement is fixed in world space. The branch grows along the named link's +Y, and its two boundary times are film seconds.

## @evidence contracts/development/design.md#principled-representation

The plan requires one non-root hinge with no coupling or interlock and fixes the other links. A bounded hinge must cover the tip turn's possible range from −90 to +90 degrees.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The rig supplies the rest hinge, pivot and branch direction. The request supplies only the remaining beam properties and the existing world wind.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence contracts/development/common.md#meaningful-documentation

The entity plan keeps the base fixed and renders the prepared beam's tip tangent with its rigid branch link. The clock keeps the first and last poses on held regions.

## @evidence contracts/development/implementation.md#principled-implementation

The rig's prepared rest reader places the hinge once. The cross product of world branch direction and mean wind sets the bend axis. Its alignment with the world hinge determines the sign of the Engine's tip turn. Animation writes only that hinge's travel, so the ordinary entity reader moves its real link and preserves the fixed root.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads one rest frame and binds the fixed wind response and the two endpoint angles. In-window playback samples one angle without repeating FK, preparing the wind again or simulating the beam. Held reads use the prepared endpoints.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IVegetationSiblingPose

## @evidence contracts/development/common.md#meaningful-documentation

The branches share the entity's fixed world placement, authored wind and film-second window. Each grows along its own hinge's +Y.

## @evidence contracts/development/design.md#principled-representation

The tuple declares at least two branch requests. Preparation enforces distinct hinges with one parent, each independent, with all other joints fixed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The request reuses the single-branch wind, clock, placement and beam contracts. Each branch adds only its link and material.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence contracts/development/common.md#meaningful-documentation

One articulated plan places the siblings' independent rigid tip tangents at each film second. Both boundary poses are held, and the branch index is part of a branch-specific refusal's input path.

## @evidence contracts/development/implementation.md#principled-implementation

All authored hinges have the same parent and every other joint is fixed. Each hinge uses that link's own world rest origin, direction and signed hinge axis, so siblings never change the rest frame used by another bend. The authored wind field supplies the shear and gust phase at each independent rest midpoint. A revolute limit must contain the signed tip turn's full arctangent range from -90 to +90 degrees.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation admits the rig and demands the selected rest frames together. It prepares the shared wind field once, binds one response and two endpoint angles per hinge, and captures the fixed root. Each in-window read evaluates one angle per hinge. Outside the window it copies the prepared boundary travels.
