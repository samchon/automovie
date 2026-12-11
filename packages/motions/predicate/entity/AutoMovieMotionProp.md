# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence contracts/development/common.md#meaningful-documentation

An entity result carries joint motion and the findings about its authored tracks or the resulting pose.

## @evidence contracts/development/implementation.md#principled-implementation

Track admission retains the known root if no pose can be certified. A pose violation after valid samples keeps the admitted prefix and its actual events.

## @evidence contracts/development/implementation.md#efficient-algorithms

Tracks, pending samples and the rig are prepared once. Preview samples read the retained bounded plan.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

## @evidence contracts/development/common.md#meaningful-documentation

A fracture result supplies an ordered replacement or the finding that keeps the source intact.

## @evidence contracts/development/implementation.md#principled-implementation

The original entity carries its current pose when no replacement could be realized. Refusal reports its source time and world location where available.

## @evidence contracts/development/implementation.md#efficient-algorithms

The hull is partitioned once. Geometry failure reports the originating message with no replacement computation.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence contracts/development/common.md#meaningful-documentation

The result carries the shared piece trajectory and any located floor limit.

## @evidence contracts/development/implementation.md#principled-implementation

A detected first contact truncates usable movement at that actual world instant. Admission failure leaves available staged shards at their captured pose.

## @evidence contracts/development/implementation.md#efficient-algorithms

One prepared ballistic path serves every shard and gives the stored floor witness.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence contracts/development/common.md#meaningful-documentation

The result carries each piece's placed trajectory and any failed release or floor constraint.

## @evidence contracts/development/implementation.md#principled-implementation

At first floor contact the result retains the admitted portion. Unavailable extents retain the captured shards rather than inventing velocities.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operation prepares one path per piece and reuses the common vertical contact limit.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence contracts/development/common.md#meaningful-documentation

Each available shard stays visible through its own contact or through the solved portion of an incomplete drop.

## @evidence contracts/development/implementation.md#principled-implementation

A shard without a proved landing keeps the available motion or entry pose and contributes its own finding. Only proved contacts emit cues.

## @evidence contracts/development/implementation.md#efficient-algorithms

One common ballistic path supplies the falling positions and each prepared contact fixes that piece's held pose.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence contracts/development/common.md#meaningful-documentation

The output keeps the admitted roll or the authored release frame and its support finding.

## @evidence contracts/development/implementation.md#principled-implementation

A refused kernel never fabricates a displacement. A known release supplies the entry pose on the same film clock.

## @evidence contracts/development/implementation.md#efficient-algorithms

Root binding converts the already prepared physical sampling function into a placed entity once.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence contracts/development/common.md#meaningful-documentation

The output keeps the admitted slide or the authored release frame and its support finding.

## @evidence contracts/development/implementation.md#principled-implementation

The existing sliding physical plan is sampled unchanged when admitted. A rejected release can remain visible with a located error.

## @evidence contracts/development/implementation.md#efficient-algorithms

The entity adapter binds one plan, and time reads use that plan without new admission.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence contracts/development/common.md#meaningful-documentation

The output supplies the disc motion or a located support or parameter error.

## @evidence contracts/development/implementation.md#principled-implementation

When no rotation and centre frame is admitted, the result records the actual spin point and leaves the caller's staged frame available.

## @evidence contracts/development/implementation.md#efficient-algorithms

The successful root sampler reuses the physical plan and its existing flat cue.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

## @evidence contracts/development/common.md#meaningful-documentation

The output supplies the actual release hold or solved movement even if the drop does not land.

## @evidence contracts/development/implementation.md#principled-implementation

The kernel supplies the available motion independently of the error. The adapter keeps its exact witness time and world point and never adds a landing cue.

## @evidence contracts/development/implementation.md#efficient-algorithms

One fixed physical preparation supplies the ready pose reads, which share the product's normal entity-plan representation.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence contracts/development/common.md#meaningful-documentation

The film receives an authored hold when the wind field fails admission and otherwise receives the flutter result.

## @evidence contracts/development/implementation.md#principled-implementation

Field refusal retains the measured input and the prop's available release. An admitted field delegates actual motion and its findings to the flutter owner.

## @evidence contracts/development/implementation.md#efficient-algorithms

The wind field is prepared once and used only in the fall's preparation.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence contracts/development/common.md#meaningful-documentation

The placed branch receives its real bend or a held entry with any located findings.

## @evidence contracts/development/implementation.md#principled-implementation

A refused hinge or wind does not fabricate sway. The held plan preserves the authored root.

## @evidence contracts/development/implementation.md#efficient-algorithms

The adapter prepares the placed hinge and binds the branch's response once.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence contracts/development/common.md#meaningful-documentation

The placed siblings keep available branch motion when a sibling bend is refused.

## @evidence contracts/development/implementation.md#principled-implementation

Each independent bend supplies its own findings and measured hinge site. A failed branch remains at rest while other admitted branches keep their sampled motion.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each branch is prepared once against the same wind field. The pose reads the retained per-branch response.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IRootResult

## @evidence contracts/development/common.md#meaningful-documentation

The result separates admitted entity plans from failed requests with available motion or no kernel placement.

## @evidence contracts/development/design.md#principled-representation

A failure retains its typed physical cause and exact world evidence and carries an available value independently of admission.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The operation uses the same entity plan as ordinary stage playback.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.IFractureResult

## @evidence contracts/development/common.md#meaningful-documentation

The operation describes its piece-plan type and the kind of geometric or motion error it can report.

## @evidence contracts/development/design.md#principled-representation

A failed request can keep prepared piece geometry and motion. An unavailable replacement is represented by null.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The alias adds no separate pose reader or publication policy.

# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.FractureFallCause

## @evidence contracts/development/common.md#meaningful-documentation

The public cause union names local shard constraints and the ballistic and contact owners' exact causes.

## @evidence contracts/development/design.md#principled-representation

The local timing and floor violations are distinct from a numerical contact proof failure.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The operation preserves the owning solver's cause rather than flattening it to a common string.
