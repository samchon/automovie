# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.create

## @evidence .agents/skills/contracts/clauses.md#api-composition

`create` calls only `src/internal/templates/declareEnvironment.ts`, which spreads the declaration and sets `type: "environment"`. Entry order and anchor paths are untouched, forward references and cycles are kept for the compiler, and nothing is defaulted. `src/executable/cases/layoutCreate.test.ts#places an entry on the anchor of one declared after it, and keeps the source order`, `src/executable/cases/layoutCreate.test.ts#reports an anchor no entry has, naming the anchors there are` and `src/executable/cases/layoutCreate.test.ts#reports entries that stand on each other, naming the circle once` check those three behaviours. The catalog case varies location, seed, choices, axes, north bearing, frame, space, control limits, sights, links, light sets, openings and couplings through it.

In earlier checks forward references preserved declaration order. The compiler reported the missing anchor and named the anchor cycle once.

`stages changes on axes declared by the root place` in `src/executable/cases/layoutCreate.test.ts` switches the sign at one second. An invalid option yields a reference finding and retains the initial state. In the same file `a prepared shot follows layout north and the model viewing distance independently` turns north from 0 to 90 degrees and reads the sun turn from +Z to +X in the picture without moving the screen. `binds the active copies of a gate threshold` in `src/templates/gate/AutoMovieEnvironmentGate.test.ts` places the control limit on the layout. It reports one breach between seconds 3 and 4 and preserves the motion.

Earlier checks passed for the root sign change at one second, the sun's turn with the screen fixed and the gate breach with motion preserved.

The public export in `src/templates/index.ts` reaches the same `declareEnvironment.ts` for direct layouts and both `Structure` wrappers. `readEnvironmentSource.ts` selects active entries and enumerates their model uses. `readEnvironmentSpace.ts` handles nested placements. The earlier results on choices and gate limits do not include the revised missing-fill and control-path consumers. The public layout, its two wrappers and the staged `nestedSpaces.test.ts` and `panelRooms.test.ts` uses have no combined result for this revision.

- satisfied: false

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

The template maps each room key to its id. `declareOutline` copies the rectangle origin and dimensions, polygon vertices and holes or ordered edge keys and their reversal flags. Each level retains its id, elevation, height, edges, walls and open flag. The opening id and kind are labels. `between` names the rooms, with a null destination outdoors. A named edge or pair of points selects the wall. The offset is relative to its center and the sill defaults to zero.

An omitted fill declares one void of the supplied width and height. The outline stays on the opening and the joint values stay on the supplied fill. For a part, `demandOpeningFill.ts` calls the public `Feature.demand` with the mount role, the aperture patch if named and a control per listed joint. `src/internal/primitives/demandModel.ts` retains the caller's mount, role mappings and size limits. The default mount is `mount`. The compiler receives the outline separately so an edit can change the effective limit without replacing the part.

Wall and slab thickness pass through as supplied. `Feature.finish` takes the wall color and finish. `BUILDING_FLOOR`, exported as `AutoMovieEnvironmentDefaults.FLOOR` through `placeDefaults.ts`, supplies the default floor through `Feature.finish` with color `#918575`. Omitted openings and stairs give empty lists.

`building` calls `src/internal/templates/declareEnvironmentBuilding.ts` and `demandOpeningFill.ts`. It passes the storeys to the public `Building.building` so repeated fills share one definition. An unknown footprint type passes through unchanged. The former balanced expression for the outline bounds has been removed. `src/internal/test/declarationFaults.test.ts` checks a narrower cut, a tighter caller bound and an unknown footprint.

`demandOpeningFill` returns a filling that is not a part use as stated. `retains an ordinary model in an outlined opening` in `src/internal/test/carrierProfiles.test.ts` mounts such a model, changes it, and reads a missing aperture, a missing joint, a frame 1.2 m wide and a frame 2.2 m high in a stated outline of 1 by 2 m, each reported once at the filling. For the two oversize frames the model keeps its size and the cut stays 1 by 2 m. `packages/geometry/src/internal/environment-runtime/environmentBuilding.ts` now reports that excess, and only for a filling that is neither a part use nor an installation, so a part keeps its own demand without a second report. The earlier defect is repaired.

Config previously rejected calls outside the permitted declaration layers. The template now sends all declared levels to the building primitive. The inventory and layer checks subsequently passed. Earlier checks passed for reuse, a conflicting model, restoration and the outlined filling.

In those checks the oversized filling kept its dimensions beside the stated opening. A narrower cut still constrained the part.

The old outline expression stayed on the part when a caller replaced the cut. `src/internal/templates/demandOpeningFill.ts` now uses `Feature.demand` only for the mount, aperture and joint controls. `declareEnvironmentBuilding.ts` passes the outline separately to `Building.building`. The layout case in `src/internal/test/declarationFaults.test.ts` reads the caller’s original bound, then checks the compiled result for a narrower cut, a lower cut, a tighter caller width and both width limits together. Each misfit has one range cause on the affected axis, with the original frame and neighboring placement retained.

Earlier checks passed for layout fit, the edited cut, the complete mount, site, control and size demand, shared models and ordinary fillings through both the layout and the nested structure. The unknown footprint case passed with a weaker assertion.

`AutoMovieCompiler.environment.compile` hands the current outline to Geometry's `bindOpeningSizes.ts`. The revised case in `src/primitives/AutoMovieEnvironmentBuilding.test.ts` checks `spaceLayers`, `routeGraph` and `linkRoute` after opening the same narrower cut. The earlier case changed the opening and the cut together on restoration.

The fixed-cut case passed in earlier checks. The earlier footprint check accepted any error. Geometry’s `buildingWalls.ts` forwarded an unknown outline to the rectangle fallback in `environmentOutline.ts`, so a bad area could hide an unknown discriminator. `src/internal/test/declarationFaults.test.ts` now requires one placement finding on `levels.floor.rooms.hall.outline.type`, the unaffected neighbor and restoration in the same session. The revised discriminator, reuse, slot and ordinary filling checks need execution. Independent review and checks of the nested layout and the Motions consumers in `placedBuilding.test.ts`, `panelRooms.test.ts` and `nestedSpaces.test.ts` remain outstanding on the same revision.

An explicit fill with its model missing could throw at the part check in `demandOpeningFill.ts` before reaching `Building.building`. Both the demand and sharing steps now preserve that explicit fill. The caller did not request a void. No recorded run covers the resulting compiler diagnosis or the neighboring room on this path.

A null source previously reached the membership test in `demandOpeningFill.ts`. The helper now returns the explicit fill with its values, aperture and joint names untouched when the model is null or missing. `Building.building` leaves that source outside the shared model table, so it cannot suppress the next definition. Geometry's `ENVIRONMENT_KINDS.ts` records the level and opening ids before `environmentInput.ts` reports the missing model. The raw compiler case in `packages/compiler/src/AutoMovieCompilerEnvironment.test.ts` bypasses this mapping, so it cannot establish whether the adjacent fill survives the public template.

- satisfied: false

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareEnvironmentLift.ts`, which sends a raw car, reference or use to `Track.carrier` and then demands car and plate names through the public `Feature.demand` for a part use only and keeps other sources as stated. Each door coupling now carries the caller's rows, or a declared window `{ halfWidth, plateau: 0.5 }` for a numeric `unlocking`, and Geometry lowers the window in `packages/geometry/src/internal/environment-runtime/resolveEnvironmentCoupling.ts`. No profile is derived in this package and no entrance is fabricated.

`src/internal/test/carrierProfiles.test.ts` compares a raw car with its wrapped use and varies numeric and custom `unlocking` through this function with a declared call plate, reads the compiled track and both landings, and faults a named site and joint of a supplied car beside a sound placement. `src/internal/test/declarationFaults.test.ts` checks empty entrances and stop removal, reorder and restore. The Motions case `conveyance-lift-landings` plays a declared car and declared doors through the lift, and `placedLift.test.ts` reads the compiled unlocking zones.

`declareEnvironmentLift` now passes the whole carrier to `AutoMovieEnvironmentTrack.carrier` so that the car, doors and fittings share one set of model declarations. `Layout.lift shares one supplied model across the car and both call plates` in `src/internal/test/declarationFaults.test.ts` previously reported duplicate ids because only the landings shared definitions. In earlier checks the explicit reference, repeated model, fresh session and restored declaration produced equal results.

`Layout.lift moves only the supplied door at the occupied landing` in the same file exports `plainDoor()` to a scene and uses the asset at both stops with aperture `way` and joint `swing`. In the earlier focused case at 0 and 3 m a 60-degree turn moved only the door beside the cab. All three part transforms matched the direct part at each landing, on closing and in a fresh session.

A subsequent failure revealed that both supplied doors lost the swing joint because the scene kept its dependent tip without the joint. `scenePlaces` in `packages/geometry/src/internal/part-model/assemblePartModel.ts` now emits the hinge, and `packages/geometry/src/internal/model-runtime/suppliedModel.ts` recovers the drawing joints through `affordanceJoints.ts`. Earlier checks after the repair covered the exported hinge, the tip riding it and the leaf as its only part. Raw and wrapped cars gave the same demands.

In those checks the exported swing joint owned only the leaf. The supplied and direct doors matched at both landings, including after closing and recompiling.

Part checks on the call plate, landing fill and normalized cab could fail before a stop reached the compiler. `declareEnvironmentLift.ts` and `demandOpeningFill.ts` now add demands only when a use is present. `Track.carrier` retains each faulty source with its named fitting, door or car. An omitted optional plate still contributes no fitting. The controls in `src/internal/test/carrierProfiles.test.ts` vary site and joint names on present models. Source omission, null and retention of the other landing remain unverified.

- satisfied: false
