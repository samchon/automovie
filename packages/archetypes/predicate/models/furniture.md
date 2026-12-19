# src/models/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBarrelArchetype` declares the barrel family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBarrel.create` path through `createBarrelArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBarrel.create` builds a steel drum or a 50 L keg with two rim holds and a stacking site. `furnitureCases.ts` case "furniture-barrel-steel-drum" checks a drum 22.5 in across, 34.75 to 35.25 in tall and 38.4 to 43 lb (Pipeline Packaging DWG20459, DWG20443). Case "furniture-barrel-keg" checks a DIN keg 381 +/- 2 mm across and 600 +/- 3 mm tall (KegLand). Both cases check that the left and right holds sit at the +X and -X ends of the top rim facing out, and that the stacking site lies centred on the top inside the rim. `AutoMovieArchetypeBarrel.test.ts` checks over 200 seeds that the keg stays inside KegLand's diameter and height, and that every steel drum is 22.5 in across and one of the two Pipeline Packaging drawings, its height with that drawing's weight, both drawn.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBedArchetype` replays the selected bed kind through its family declarations of dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.create` path through `createBedArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.create` selects the bed family by `kind`. `AutoMovieArchetypeBed.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family. It also checks that every kind's banded dimension at twice its maximum is refused with a finding that names the dimension. `bedCases.ts` case "bed-dispatch-single" checks that a single platform bed's base stands on the floor and its surface lies on top of the mattress and spans it.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.single

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.single` signature only types the platform-bed producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.single` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.single` names `AutoMovieArchetypePlatformBed.create` with `kind: "single"` as the single bed's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "single" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` case "bed-dispatch-single" checks that the single bed's base stands on the floor under a surface on top of its mattress.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.double

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.double` signature only types the platform-bed producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.double` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.double` names `AutoMovieArchetypePlatformBed.create` with `kind: "double"` as the double bed's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "double" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` case "bed-platform-double" checks that the double bed's base stands on the floor, its surface at the bed's height and its headboard against the head end, topping the mattress.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.mattress

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.mattress` signature only types the mattress producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.mattress` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.mattress` names `AutoMovieArchetypeMattress.create` as the loose mattress's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "mattress" })` builds the same body as that producer from seeds 1 and 7. `furnishingCases.ts` case "furnishing-loose-mattress" checks that the mattress stands at height zero and spans its width, thickness and length along x, y and z.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.hospital

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.hospital` signature only types the hospital-bed producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.hospital` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.hospital` names `AutoMovieArchetypeHospitalBed.create` as the hospital bed's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "hospital" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` case "bed-hospital" checks that both siderails top 0.22 m over the patient surface (GoBed II).

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.gurney

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.gurney` signature only types the gurney producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.gurney` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.gurney` names `AutoMovieArchetypeGurney.create` as the stretcher's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "gurney" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` cases "bed-gurney" and "bed-gurney-raised" check that the deck stands at the 0.6 m and 0.8 m litter heights over casters on the floor.

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.crib

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.crib` signature only types the crib producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.crib` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.crib` names `AutoMovieArchetypeCrib.create` as the full-size crib's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "crib" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` case "bed-crib-28x52.375" checks that no slat gap exceeds 2 3/8 in (16 CFR 1508.4).

# src/models/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.bunk

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.bunk` signature only types the bunk-bed producer factory; it has no body and its target family declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBed.IProducers.bunk` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBed.IProducers.bunk` names `AutoMovieArchetypeBunkBed.create` as the bunk bed's producer. `AutoMovieArchetypeBed.test.ts` checks that `AutoMovieArchetypeBed.create({ kind: "bunk" })` builds the same body as that producer from seeds 1 and 7. `bedCases.ts` case "bed-bunk" checks that the upper mattress stands 0.91 m over the lower (IKEA MYDAL).

# src/models/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBookcaseArchetype` declares the bookcase family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBookcase.create` path through `createBookcaseArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBookcase.create` builds an open bookcase of evenly pitched shelves between two sides. `furnitureCases.ts` case "furniture-bookcase" checks that the lowest shelf stands one sixth of the height over the floor and each next shelf one sixth of the height over the last (BILLY). It also checks that every shelf lies inside both the left and the right side.

# src/models/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createBunkBedArchetype` declares the bunk-bed family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeBunkBed.create` path through `createBunkBedArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBunkBed.create` stacks two mattresses on four posts with guarded upper sides. `bedCases.ts` case "bed-bunk" builds it with a 0.15 m mattress and checks that a post stands on the floor and the upper mattress stands 0.91 m over the lower (IKEA MYDAL). It also checks that a guardrail tops 5 in over the thickest 19 cm mattress, that the climbing side stops no more than 15 in short of the foot end (16 CFR 1513.3), and that both guardrails' head ends agree.

# src/models/furniture/AutoMovieArchetypeConsole.ts#AutoMovieArchetypeConsole.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createConsoleArchetype` declares the console family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeConsole.create` path through `createConsoleArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeConsole.create` builds a work surface on two panels in front of an equipment bay. `furnitureCases.ts` case "furniture-console" checks that the surface stands at the console's height against the bay's front, and that the bay is as high as the surface. It also checks that both panels stand on the floor and hold the surface from its underside with outer faces the console's width apart, and that the operator's edge lies on the surface's front.

# src/models/furniture/AutoMovieArchetypeCrib.ts#AutoMovieArchetypeCrib.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCribArchetype` declares the crib family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCrib.create` path through `createCribArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCrib.create` builds a slatted crib within the interior limits of 16 CFR 1508. `bedCases.ts` cases "bed-crib-28x52.375", "bed-crib-27.375x51.75" and "bed-crib-28.625x53" check, at the nominal and both limit interiors, that every slat row runs from its lower rail's top to the top rail's underside. They also check that no clear gap between slats, nor between the first slat and its post, exceeds 2 3/8 in (16 CFR 1508.4), that the support lies 26 in under the rails in its lowest setting (16 CFR 1508.3), and that the side rail tops 35 in (ASTM F1169).

# src/models/furniture/AutoMovieArchetypeDrawerUnit.ts#AutoMovieArchetypeDrawerUnit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createDrawerUnitArchetype` declares the drawer-unit family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeDrawerUnit.create` path through `createDrawerUnitArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDrawerUnit.create` builds a chest of drawers or a filing cabinet whose drawers slide out along +Z. `furnishingCases.ts` case "furnishing-filing-cabinet-shut" checks that a shut filing cabinet stands at height zero and spans its width, height and depth. Case "furnishing-filing-cabinet-open" checks that drawing `drawer1` out by 0.15 m adds 0.15 m to the cabinet's depth. Case "furnishing-chest-of-drawers" checks that a chest stands on the floor and spans its width and height.

# src/models/furniture/AutoMovieArchetypeGurney.ts#AutoMovieArchetypeGurney.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createGurneyArchetype` declares the gurney family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeGurney.create` path through `createGurneyArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGurney.create` builds a stretcher whose deck stands at the litter height on casters. `bedCases.ts` cases "bed-gurney" and "bed-gurney-raised" build it at 0.6 m and 0.8 m litters. They check that the casters stand on the floor and the deck stands the litter height over it. They also check that the mattress lies on the deck as thick as the bed states, that the surface lies on top of the mattress and spans it, and that the two sides stand at the edges of the surface.

# src/models/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createHighChairArchetype` declares the high-chair family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeHighChair.create` path through `createHighChairArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHighChair.create` builds a child's raised seat in a shell on legs. `furnitureCases.ts` case "furniture-high-chair" checks that the seat contact sits at the middle of the seat's front edge at the seat height and faces up, and that the shell tops the seat height. It also checks that the back rises from the seat to the full height behind it, and that each leg ends inside the footprint's width.

# src/models/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createHingedCabinetArchetype` declares the hinged-cabinet family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeHingedCabinet.create` path through `createHingedCabinetArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHingedCabinet.create` builds a wardrobe or a locker behind hinged doors. `furnishingCases.ts` case "furnishing-wardrobe" checks that a wardrobe stands at height zero and spans its width and height. Case "furnishing-locker" checks that a locker stands on the floor and spans its width, that its side spans the body's height, and that its leg spans the `legs` dimension.

# src/models/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createHospitalBedArchetype` declares the hospital-bed family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeHospitalBed.create` path through `createHospitalBedArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHospitalBed.create` builds a hospital bed with a siderail along each edge of its patient surface. `bedCases.ts` case "bed-hospital" builds it at a 0.5 m litter and checks that each siderail tops 0.22 m over the patient surface (GoBed II) and that both top the same height. It also checks that a siderail is as long as the surface and that the siderails stand against the base's edges, outside the surface.

# src/models/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLecternArchetype` declares the lectern family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLectern.create` path through `createLecternArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLectern.create` builds a cabinet whose top slopes up from a front ledge into a reading plane. `furnitureCases.ts` case "furniture-lectern" checks that the front ledge is the cabinet's top front edge, that the reading plane runs from that ledge to the top site, and that the plane reaches the full height at the back.

# src/models/furniture/AutoMovieArchetypeLoad.ts#AutoMovieArchetypeLoad.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createLoadArchetype` declares the load family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeLoad.create` path through `createLoadArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLoad.create` builds a crate or a sack whose mass is its own plus its contents. `furnitureCases.ts` case "furniture-load-crate" checks that a 2.5 kg crate with 22.5 kg of contents weighs 25 kg. Case "furniture-load-empty-crate" checks that a crate with no contents weighs its own `mass` dimension. Case "furniture-load-sack" checks that a sack weighs its full 25 kg. `AutoMovieArchetypeLoad.test.ts` checks that a 2.5 kg crate admits contents from none to 22.5 kg, the HSE INDG143 25 kg whole, both ends included, refuses -1 kg and 22.6 kg under `load` with the feasible range 0 to 22.5 kg, and that a filled sack refuses any contents with the range 0 to 0 kg.

# src/models/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createMattressArchetype` declares the mattress family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeMattress.create` path through `createMattressArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeMattress.create` builds a loose mattress lying on the floor. `furnishingCases.ts` case "furnishing-loose-mattress" checks that, with no parameters, the mattress stands at height zero and its extent equals its `width` along x, its `thickness` along y and its `length` along z.

# src/models/furniture/AutoMovieArchetypePlatformBed.ts#AutoMovieArchetypePlatformBed.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createPlatformBedArchetype` declares the platform-bed family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypePlatformBed.create` path through `createPlatformBedArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePlatformBed.create` builds a single or double bed: a mattress on a base with a headboard. `bedCases.ts` case "bed-platform-double" checks that the base stands on the floor and the surface stands at the bed's height. It also checks that the headboard stands against the head end of the base and tops the mattress.

# src/models/furniture/AutoMovieArchetypeSafe.ts#AutoMovieArchetypeSafe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createSafeArchetype` declares the safe family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeSafe.create` path through `createSafeArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSafe.create` builds a safe whose door hangs on the chosen side. `furnitureCases.ts` case "furniture-safe-right-hinge" checks that the door fills the opening between both stiles and that a right hinge hangs the door's site on the +X side. It also checks that the door's site stands at the body's front, 26 in deep, and that the safe weighs 1081 lb (AMSEC BFX6030). Case "furniture-safe-left-hinge" checks that a left hinge hangs the door's site on the -X side of the opening.

# src/models/furniture/AutoMovieArchetypeSeat.ts#AutoMovieArchetypeSeat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createSeat` declares the seat family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeSeat.create` path through `createSeat` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSeat.create` builds chairs, benches and stools with one sitter's place per seat width. `seatCases.ts` case "seat-bench" checks two 610 mm places (NKBA), the left place centred a quarter along, and the seat at the middle of ADA 903.5's 0.43 to 0.485 m. Case "seat-backless-bench" checks three 610 mm places, and case "seat-bar-stool" checks a footrest a chair's seat height under the seat (Blackler et al. 2018). Case "seat-breakaway-chair" checks that a 39.9 J hit leaves the chair whole and a 40 J hit breaks the legs and back off the seat. Case "seat-dining-chair" checks that a chair with no fracture energy stays whole.

# src/models/furniture/AutoMovieArchetypeShowcase.ts#AutoMovieArchetypeShowcase.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createShowcaseArchetype` declares the showcase family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeShowcase.create` path through `createShowcaseArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShowcase.create` builds a glass display counter from a catalogue model. `furnitureCases.ts` cases "furniture-showcase-PW-SC482" and "furniture-showcase-PW-SC702" check that each case is 48 in or 70 in wide, 38 in tall and 20 in deep, and weighs 170 lb or 190 lb. They also check that the counter edge runs along the top front.

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createStorageArchetype` replays the selected storage kind through its family declarations of dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.create` path through `createStorageArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.create` selects the storage family by `kind`. `AutoMovieArchetypeStorage.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as its own family. It also checks that every kind's banded dimension at twice its maximum is refused with a finding that names it. `furnitureCases.ts` case "furniture-storage-filing-cabinet" checks four drawers, each one quarter of the height over the last, each coming out by the 23 1/2 in filing length (HON 510). Case "furniture-storage-filing-cabinet-drawn" checks each drawn front one filing length out of the cabinet.

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.wardrobe` signature only types the hinged-cabinet producer factory; it has no body and its target declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.IProducers.wardrobe` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.IProducers.wardrobe` names `AutoMovieArchetypeHingedCabinet.create` with `kind: "wardrobe"` as the wardrobe's producer. `AutoMovieArchetypeStorage.test.ts` checks that `AutoMovieArchetypeStorage.create({ kind: "wardrobe" })` builds the same body as that producer from seeds 1 and 7. `furnishingCases.ts` case "furnishing-wardrobe" checks that the wardrobe stands on the floor spanning its width and height.

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.chest` signature only types the drawer-unit producer factory; it has no body and its target declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.IProducers.chest` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.IProducers.chest` names `AutoMovieArchetypeDrawerUnit.create` with `kind: "chest"` as the chest of drawers' producer. `AutoMovieArchetypeStorage.test.ts` checks that `AutoMovieArchetypeStorage.create({ kind: "chest" })` builds the same body as that producer from seeds 1 and 7. `furnishingCases.ts` case "furnishing-chest-of-drawers" checks that the chest stands on the floor spanning its width and height.

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.filingCabinet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.filingCabinet` signature only types the drawer-unit producer factory; it has no body and its target declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.IProducers.filingCabinet` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.IProducers.filingCabinet` names `AutoMovieArchetypeDrawerUnit.create` with `kind: "filingCabinet"` as the filing cabinet's producer. `AutoMovieArchetypeStorage.test.ts` checks that `AutoMovieArchetypeStorage.create({ kind: "filingCabinet" })` builds the same body as that producer from seeds 1 and 7. `furnitureCases.ts` case "furniture-storage-filing-cabinet" checks each drawer's travel of 23 1/2 in (HON 510).

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.locker` signature only types the hinged-cabinet producer factory; it has no body and its target declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.IProducers.locker` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.IProducers.locker` names `AutoMovieArchetypeHingedCabinet.create` with `kind: "locker"` as the locker's producer. `AutoMovieArchetypeStorage.test.ts` checks that `AutoMovieArchetypeStorage.create({ kind: "locker" })` builds the same body as that producer from seeds 1 and 7. `furnitureCases.ts` locker cases check each Lyon 5042 model's width and depth, a door starting 6 in over the floor at the legs' top, a hat shelf 48 in over the legs, and a height of 6 + 72 in.

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary The `IProducers.bookcase` signature only types the bookcase producer factory; it has no body and its target declaration builds over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStorage.IProducers.bookcase` signature adds no call path and hides no calculation; its producer reaches genuine model-compiler services only.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStorage.IProducers.bookcase` names `AutoMovieArchetypeBookcase.create` as the bookcase's producer. `AutoMovieArchetypeStorage.test.ts` checks that `AutoMovieArchetypeStorage.create({ kind: "bookcase" })` builds the same body as that producer from seeds 1 and 7. `furnitureCases.ts` case "furniture-bookcase" checks shelves one sixth of the height apart (BILLY).

# src/models/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createTableArchetype` declares the table family's dimensions, parts, connections, sites, materials and mass properties and uses model-compiler draw, derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeTable.create` path through `createTableArchetype` reaches only genuine model-compiler services with no moved or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTable.create` builds tables, desks and counters whose top carries edge ledges and a stacking site. `tableCases.ts` cases "table-ledges-dining", "table-ledges-altar", "table-ledges-counter" and "table-ledges-pupil-desk" check that each ledge starts and ends at its corner of the top. Cases "table-supports-dining", "table-supports-pupil-desk", "table-supports-altar" and "table-supports-counter" check that each leg, pedestal or base stands on the floor and reaches the top's underside. Cases "table-service-counter-standard" and "table-service-counter-length36" check 30 in and 36 in counter tops (Delfield), and the 36 in case keeps both ends of the stacking site inside the top's edges. Case "table-bar" checks 12 in of knee room under the bar top's front (NKBA Guideline 9), with the base reaching the top's back edge.
