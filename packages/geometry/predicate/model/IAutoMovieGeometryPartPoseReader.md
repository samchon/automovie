# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.pose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pose` gives the frames of the requested ports and the values of the requested controls at one setting of a model. `src/internal/part-model/preparePartReader.ts` reads them from the compiled joints, laws and latches, whatever the model is. Compiler offers it to productions through `packages/compiler/src/internal/session/part-model/installParts.ts`. Time and drive stay with Kinematics.

A hinge and a slide have one coordinate that counts from their home. A ball has the swings `x` and `y` and the `twist`, each with its own rest. A value beyond a limit is posed as asked and reported.

The reader used to turn a ball about one axis and to leave out its swings, rest and limits. It now reads all three, and `src/internal/part-model/preparePartBall.ts` takes the turn and the limits from the operations of the staged rig. No case poses a ball through this reader yet. That case, the suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the links between the root and the requested ports are evaluated. No solid, web, shape or mass is built.
- Shape construction: Reviewed and inapplicable. Frames are composed and no surface is made.
- Spatial queries: Reviewed and inapplicable. Links are followed by name to the root.
- Coupling: Reviewed and applied. Only the laws that the requested coordinates depend on are read, each leader before its followers. An earlier setting is read first, and its findings carry `from` in front. A latch that is shut at both settings keeps its coordinate.
- Numerical decisions: Reviewed and applied. The limits of a ball depend on its other coordinates, so they are read on the finished pose. A single coordinate is compared with its stops exactly, and a law with a difference of 1e-12 of its value for rounding. A value without end is refused.
- Approximation: Reviewed and applied. A table is linear between its rows, as its law states. Nothing else is fitted.

`src/internal/part-model/preparePartReader.test.ts#compiles and evaluates only reachable coupling laws for requested ports and controls` counts the laws. `#expands coupled latch gates in previous pose, skips unrelated preview laws, and reuses placed model moments` covers a latch, and `#preserves valid ports and controls on mixed requests, reports prior-state from errors and typed linkFrameResult` covers wrong names beside right ones.

Cases still due: a ball with both swings, a twist and a rest away from zero compared with the staged rig, its border and narrowed ranges, two controls on one coordinate, and a port on a chain of joints about different axes compared with separately composed frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader belongs to one compiled model and keeps what cannot change with it: chains of links, frames at rest, compiled laws and the ball operations, each made at its first need. It also keeps the last frame of each moving link and takes it again when the frame of its parent and its own coordinates are the same. Links shared by several ports are evaluated once per pose. At most 64 choices of laws are kept.

`src/internal/part-model/preparePartReader.test.ts#caches link rest inverses, channel rest entries and link moments across repeated queries with equal results` and `#memoizes active law plans and skips unmoved branches across repeated poses and solids` count the reads. `src/model/AutoMovieGeometryModel.test.ts#preparePart and IAutoMovieGeometryPartPoseReader evaluate pose, linkFrame, linkFrameResult, solids, webs, and driveInertia with reuse and edit/undo parity` compares a hinge at 0, 45 and 0 degrees with fresh readers.

Cases still due: the same counts and comparison for a ball.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`linkFrame` takes the name of a link and the values of controls and gives the place of that link in the model, null for an unknown link. It is the value of `linkFrameResult` in `src/internal/part-model/preparePartReader.ts` without the findings, for a question whose names and values are known to be sound. Its documentation says that nothing is told and names `linkFrameResult` for the findings.

Placing the links of an assembled model at given values is part of the model runtime of Geometry. No time, drive or contact is read.

The link, its joints and the laws come from the compiled model, and no rule names one of them. `src/model/AutoMovieGeometryModel.test.ts#preparePart and IAutoMovieGeometryPartPoseReader evaluate pose, linkFrame, linkFrameResult, solids, webs, and driveInertia with reuse and edit/undo parity` asks for a link of a single hinge and for one that does not exist. `src/internal/part-model/preparePartReader.test.ts#compiles and evaluates only reachable coupling laws for requested ports and controls` asks for a link behind two hinges of which one follows the other by a table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The links between the root and the asked one are evaluated, and no port, solid, web or mass.
- Shape construction: Reviewed and inapplicable. No surface is made.
- Spatial queries: Reviewed and inapplicable. The link is found by name.
- Coupling: Reviewed and applied. It uses the laws that `linkFrameResult` chose.
- Numerical decisions: Reviewed and inapplicable. It adds no decision to `linkFrameResult`.
- Approximation: Reviewed and inapplicable. It adds no fit.

The findings are dropped, so a caller cannot tell a frame at a refused value from one at a good value. `linkFrameResult` tells it.

`src/model/AutoMovieGeometryModel.test.ts#preparePart and IAutoMovieGeometryPartPoseReader evaluate pose, linkFrame, linkFrameResult, solids, webs, and driveInertia with reuse and edit/undo parity` compares both readers for a hinge. Cases still due: the link of a ball.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It keeps nothing of its own. The choice of laws and the frames at rest are shared with `linkFrameResult`, and the returned frame is a copy that a caller may change.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrameResult

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`linkFrameResult` takes the name of a link and the values of controls and gives the place of that link in the model with the findings. Any link can be asked for, also one that carries no public port, which `pose` cannot name. An unknown link is a `reference` finding at `link`, told before any coordinate is read. `src/internal/part-model/preparePartReader.ts` finds the link among the compiled ones and follows it to the root.

Placing the links of an assembled model at given values is part of the model runtime of Geometry. The values are given, so time, drive and balance stay with Kinematics and contact with Physics.

Hinges, slides, balls and coupled joints on the way are read by the type of their motion, whatever the model is. The two cases named for `linkFrame` ask through this operation, because `linkFrame` hands on its value. `src/internal/part-model/preparePartReader.test.ts#preserves valid ports and controls on mixed requests, reports prior-state from errors and typed linkFrameResult` asks beyond a stop and for an absent link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An unknown link costs one lookup. A known one costs the links up to the root.
- Shape construction: Reviewed and inapplicable. No surface is made.
- Spatial queries: Reviewed and inapplicable. The link is found among own keys, so a name like `constructor` is no link by itself.
- Coupling: Reviewed and applied. Only laws that lead to the link are read. Latches are left out, because the question has no earlier setting. The coordinates that narrow a ball on the way are read too, so its limits hold.
- Numerical decisions: Reviewed and applied. Limits are told as in `pose`.
- Approximation: Reviewed and applied. Only the tables of the laws are read between their rows.

`src/internal/part-model/preparePartReader.test.ts#preserves valid ports and controls on mixed requests, reports prior-state from errors and typed linkFrameResult` covers the unknown link. Cases still due: a link behind two joints and one behind a ball, each compared with separately composed frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The chosen laws and coordinates of each asked link are kept as long as the reader, so repeated questions about D links choose D times. Coordinates belong to one question.

Cases still due: that count with a wrong link in between.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.solids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solids` gives the solids of a model at one setting, in the frame of the model. `src/internal/part-model/preparePartReader.ts` moves them with their links, and `src/internal/part-model/prepareFormedSolids.ts` gives those whose shape follows a channel. The passage through an opening asks for them in `src/internal/part-model/preparePartOpeningPassage.ts`, which the environment uses in `src/internal/environment-runtime/installEnvironment.ts`. Contact and collision stay with Physics.

`src/internal/part-model/prepareFormedSolids.test.ts#a changing solid of the root and of a mirrored use stands where its rest solid does` would fail if one of them were placed differently. A solid moved by a ball has no case yet. That case, the suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Nothing is prepared before the first question. A form that only draws adds no channel and no build, and no mass is asked for.
- Shape construction: Reviewed and applied. The stored solids serve the rest value. Another value builds the solids of that form alone. A solid that does not move is given as it is stored.
- Spatial queries: Reviewed and inapplicable. All solids are wanted, so none is left out.
- Coupling: Reviewed and applied. Coordinates are found first, then shapes, then places. A finding of a form is told once per question, however many parts it replaces.
- Numerical decisions: Reviewed and applied. The rest value is compared exactly, and a value beyond the rows takes the outer row.
- Approximation: Reviewed and applied. A shape between two rows follows the law of its form. The move is one rigid transform from the place at rest.

`src/internal/part-model/prepareFormedSolids.test.ts#every question of a posed model reads the solid at the value of its channel` and `#a sweep follows the bend of a table that a channel drives` compare shapes and places. `#a shape that cannot be built between its rows is told to every question and equal values share one array` would fail if a finding were told once only.

Cases still due: corners of a solid behind two joints and behind a ball compared with directly moved ones.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each form keeps its last 64 values with their findings in `src/internal/part-model/prepareFormSamples.ts`. The places of a link's solids are kept while their shapes and the frame of the link stay the same, so a moved branch leaves the others alone. All of it ends with the reader.

`src/internal/part-model/preparePartReader.test.ts#memoizes active law plans and skips unmoved branches across repeated poses and solids` counts the untouched branches. The public model case compares 0, 45 and 0 degrees with fresh readers.

Cases still due: the order of findings after more than 64 values, compared with a fresh reader.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.webs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`webs` gives the drawn meshes that span between moving members, such as a bellows or a curtain. `src/internal/part-model/preparePartReader.ts` finds the frames and `src/internal/part-model/preparePartWebMesh.ts` draws the strips. Compiler offers it in `installParts.ts`. A web has no solid and no mass here, and nothing in it depends on one model.

`src/internal/part-model/assemblePartModel.test.ts#Join moving members by a drawn web that follows boards, offers no solid and updates only adjacent strips (#8841)` would fail if a web left its members or became a solid. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The strips are prepared at the first question. A model without webs still has its values checked and builds nothing.
- Shape construction: Reviewed and applied. The faces are fixed once. A moved link changes its own points and the strips beside them. Every changed answer still copies all positions and normals, so that an earlier one stays as it was. The points are stated in the frame of the model. `assemblePartModel.ts` reflects the points of a web with its links, and draws the published mesh of a web that was reflected or joined into another assembly in that frame too.
- Spatial queries: Reviewed and inapplicable. Tables from links to points and strips tell what changes.
- Coupling: Reviewed and applied. A strip beside two moved links is drawn once. The strips are named to the caller after all webs are finished, so the caller may ask for another pose.
- Numerical decisions: Reviewed and applied. Frames are compared exactly with a signed zero kept distinct. A strip without area takes the direction `+Y`.
- Approximation: Reviewed and applied. The web is flat between its lines. A smooth one shares normals along each line, which changes its shading alone.

`src/internal/part-model/preparePartWebMesh.test.ts#updates only moved-link anchors and incident strips for %i-row smooth=%s web and reuses snapshots` runs with 16 and 32 rows and expects four moved points and two strips.

Cases still due: a reflected web and one of a joined assembly, whose published mesh is compared with that of the reader at rest, all points and normals compared with a web drawn anew, a web with two moved links, and a caller that asks for another pose while it is told of the strips.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The tables, the faces and the last answer are kept as long as the reader. An unchanged pose gives the same mesh again. With one moved link the drawn strips stay two when the rows double, where a full drawing takes all of them.

Cases still due: a pose that is changed and changed back, compared with a fresh reader.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.driveInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`driveInertia` takes the name of a control and gives the mass, the center and the inertia about its axis of all that hangs on its joint, in the compiled layout. `src/internal/part-model/preparePartReader.ts` adds up the links below the joint. A missing control, a channel and a control that names no axis are each refused with their own finding.

Mass properties of an assembled model belong to Geometry. The operation reads no speed, force or friction. The drive that moves the load stays with Kinematics and its dynamics with Physics. A joint that follows the control by a law without hanging on it is not part of the load, as the interface says.

A control of a ball used to read the first axis whatever it named. It now reads the axis that it names.

The links, the axis and the moments come from the compiled model. `src/internal/part-model/preparePartReader.test.ts#Retain joint inertia and skip unused fill and primitive matter calculations for ${kind} and ${n} rows` reads hinges and slides with 8 and 16 rows at two densities, and the public model case named above reads a crane with one hinge.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A refused control reads no mass. A slide needs the mass alone and no turned tensor.
- Shape construction: Reviewed and applied. The stored moments of the parts are used, and no shape is built.
- Spatial queries: Reviewed and inapplicable. The moved links are those below the joint, near or far.
- Coupling: Reviewed and applied. Moments are moved to the joint and added there, then read about the axis.
- Numerical decisions: Reviewed and applied. No sign is decided. Without any mass the center is the joint and the inertia 0. The moments of a single part keep its own center instead of dividing by its mass.
- Approximation: Reviewed and applied. The answer is for the compiled layout. In another pose the inertia of a joint with moving links below it differs, and the interface says so.

`src/internal/part-model/preparePartReader.test.ts#Retain joint inertia and skip unused fill and primitive matter calculations for ${kind} and ${n} rows` runs hinges and slides with 8 and 16 rows, changes the density and changes it back, and counts the builds. It would fail if a load kept the mass of an earlier density.

Cases still due: two parts off the axis compared with values worked out by hand, and each axis of a ball.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A load is kept per driven coordinate, so two controls of one coordinate add up once and the three of a ball stay apart. The moments of a link are placed at the first need. All of it ends with the reader.

`#drive inertia visits each immutable subtree once on demand` counts the visits.

- satisfied: true
