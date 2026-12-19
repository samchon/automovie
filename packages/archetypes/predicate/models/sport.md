# src/models/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePuck.create` only returns `createPuckArchetype(params, seed)`; its producer path declares the family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypePuck.create` reaches only `createPuckArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePuck.create` builds an ice hockey puck lying flat. `ballCases.ts` case "ball-puck" checks that the puck is 76 mm across and 25 mm thick and lies flat on the ice, and that its rim site strikes at the +Z edge, half the thickness up, spanning the whole thickness. `AutoMovieArchetypeBall.test.ts` checks that the ball selector's `puck` kind builds the same body from seeds 1 and 7.

# src/models/sport/ball/AutoMovieArchetypeShuttlecock.ts#AutoMovieArchetypeShuttlecock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeShuttlecock.create` forwards directly to `createShuttlecockArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeShuttlecock.create` has no body work beyond `createShuttlecockArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShuttlecock.create` builds a badminton shuttlecock struck at its cork nose. `swungCases.ts` case "swung-shuttlecock" checks that the racket meets the nose at the origin and that the hand closes on the cork one radius up. `AutoMovieArchetypeShuttlecock.test.ts` checks at seeds 1 to 3 in "sets sixteen feathers on a cork base standing on the origin at its drawn diameter" the feather count and the cork, in "lays each feather its drawn length from the base's top to its tip, the tips on the skirt's circle" each feather's length above the cork and its tip on the skirt's circle, and in "points the grip and the strike face down through the cork, which leads in flight" both sites' downward axis and the grip round the cork.

# src/models/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBasketballHoop.create` delegates to `createBasketballHoopArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeBasketballHoop.create`, the path through `createBasketballHoopArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBasketballHoop.create` builds a basketball hoop whose ring opens upward. `fieldCases.ts` case "field-basketball-hoop" checks that the ring's clear opening faces up. `AutoMovieArchetypeGoal.test.ts` checks that the goal selector's `basketballHoop` kind builds the same body from seeds 1 and 7.

# src/models/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeBowlingLane.create` evaluates `createBowlingLaneArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeBowlingLane.create`, the `createBowlingLaneArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBowlingLane.create` builds a ten-pin bowling lane from its approach to its pit. `courtCases.ts` case "court-bowling-lane" checks that the lane runs the USBC's 62 ft 10 3/16 in from the foul line to the pit, that the approach runs 15 ft behind the foul line, and that the headpin stands 60 ft out.

# src/models/sport/court/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCueTable.create` only returns `createCueTableArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCueTable.create` reaches only `createCueTableArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCueTable.create` builds a cue-sports table whose rails border its bed. `courtCases.ts` case "court-cue-table" checks that the cabinet stands on the floor and that the left and head rails lie against the bed.

# src/models/sport/court/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePadelCourt.create` forwards directly to `createPadelCourtArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePadelCourt.create` has no body work beyond `createPadelCourtArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePadelCourt.create` builds a walled padel court with its net. `courtCases.ts` case "court-padel" checks that the play area is 20 m between the back walls' inner faces and 10 m between the side walls', and that the net's centre stands 0.88 m high.

# src/models/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSquashCourt.create` delegates to `createSquashCourtArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSquashCourt.create`, the path through `createSquashCourtArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSquashCourt.create` builds an enclosed squash court with its front-wall lines. `courtCases.ts` case "court-squash" checks that the floor is 9.75 m between the front and back walls' inner faces and 6.4 m between the side walls'. It also checks that the front wall's out line is 4.57 m high and the tin tops 48 cm above the floor.

# src/models/sport/court/AutoMovieArchetypeTableTennisTable.ts#AutoMovieArchetypeTableTennisTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeTableTennisTable.create` evaluates `createTableTennisTableArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeTableTennisTable.create`, the `createTableTennisTableArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTableTennisTable.create` builds an ITTF table tennis table with its net. `courtCases.ts` case "court-table-tennis" checks that the playing surface stands 76 cm above the floor, is 2.74 m between its end lines and 1.525 m wide, and that the net tops 15.25 cm above it.

# src/models/sport/court/AutoMovieArchetypeTennisNet.ts#AutoMovieArchetypeTennisNet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTennisNet.create` only returns `createTennisNetArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTennisNet.create` reaches only `createTennisNetArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTennisNet.create` builds a tennis net hung between its posts. `fieldCases.ts` case "field-tennis-net" checks that the panels span the posts, 0.914 m outside the 10.97 m doubles court on each side, and that their top is the 0.914 m centre height. `AutoMovieArchetypeGoal.test.ts` checks that the goal selector's `tennisNet` kind builds the same body from seeds 1 and 7.

# src/models/sport/court/AutoMovieArchetypeVaultingTable.ts#AutoMovieArchetypeVaultingTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeVaultingTable.create` forwards directly to `createVaultingTableArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeVaultingTable.create` has no body work beyond `createVaultingTableArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVaultingTable.create` builds a men's or women's vaulting table on its column. `vaultingCases.ts` case "vaulting-table-women" checks that the women's base stands on the floor and that its column carries the top without a gap. Case "vaulting-table-women-at-men-height" checks that a women's table at 1.35 m is refused.

# src/models/sport/court/AutoMovieArchetypeVolleyballNet.ts#AutoMovieArchetypeVolleyballNet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeVolleyballNet.create` delegates to `createVolleyballNetArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeVolleyballNet.create`, the path through `createVolleyballNetArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVolleyballNet.create` builds a volleyball net strung between two posts. `courtCases.ts` case "court-volleyball-net" checks that the men's net top stands the FIVB's 2.43 m high, that the net spans 9.50 to 10 m, and that each post grip spans its `post` height. `AutoMovieArchetypeGoal.test.ts` checks that the goal selector's `volleyballNet` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeBall.create` evaluates `createBallArchetype(params, seed)`; its dispatch selects the spherical, oval or puck producer declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeBall.create`, the `createBallArchetype(params, seed)` route holds only ball-kind dispatch, declaration helpers and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBall.create` selects a sport's ball or a puck by `kind`. `AutoMovieArchetypeBall.test.ts` checks that every kind, at seeds 1 and 7, builds the same measured body as the spherical-ball, oval-ball or puck family. It also checks that every kind's banded dimension at twice its maximum is refused with a finding naming it. `ballCases.ts` case "ball-dispatch-basketball" checks that the selected basketball rests on the floor, tops at its diameter, and is gripped at its centre across that diameter.

# src/models/sport/equipment/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBaseballBat.create` only returns `createBaseballBatArchetype(params, seed)`; the producer path declares the bat family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBaseballBat.create` reaches only `createBaseballBatArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBaseballBat.create` builds a baseball bat of a read model. `swungCases.ts` case "swung-baseball-bat" checks that the default s154 bat is 35.2 in long with its sweet spot within Nathan, Smith and Russell's 5 to 6 in below the tip. `AutoMovieArchetypeClub.test.ts` checks that the club selector's `bat` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeBowlingPin.create` forwards directly to `createBowlingPin(params, seed)`; that producer declares the pin's dimensions, parts, connections, sites, physics and own formulas from its cited profile for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBowlingPin.create` has no body work beyond `createBowlingPin(params, seed)`; the producer path consists of declaration and cited profile data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBowlingPin.create` builds a USBC ten-pin standing on its base. `ballCases.ts` case "ball-bowling-pin" checks that the pin stands 15 in tall, is 4.766 in across its belly with the belly socket 4.5 in up, and weighs between the USBC's 3 lb 6 oz and 3 lb 10 oz.

# src/models/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCricketBat.create` delegates to `createCricketBatArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCricketBat.create`, the path through `createCricketBatArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCricketBat.create` builds a cricket bat standing on its toe. `strikingCases.ts` case "sport-cricket-bat" checks that the bat stands the Law's 0.9652 m with the blade's toe on the floor and that the blade is cut at the Law's 0.108 m width. `AutoMovieArchetypeStick.test.ts` checks that the stick selector's `cricketBat` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeCue.ts#AutoMovieArchetypeCue.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeCue.create` evaluates `createCueArchetype(params, seed)`; its producer supplies the cue declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeCue.create`, the `createCueArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCue.create` builds a two-piece cue joined at the origin. `strikingCases.ts` case "sport-cue" checks that the cue is 58 in long and that its butt ends at the joint, the origin.

# src/models/sport/equipment/AutoMovieArchetypeDiscus.ts#AutoMovieArchetypeDiscus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDiscus.create` only returns `createDiscusArchetype(params, seed)`; the producer path declares the discus family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeDiscus.create` reaches only `createDiscusArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDiscus.create` builds a men's or women's discus held by its rim. `throwingCases.ts` case "throwing-discus-men" checks that the men's discus weighs the admission 2 kg and that the rim ledge is on the disc's top edge toward +Z.

# src/models/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeFieldHockeyStick.create` forwards directly to `createFieldHockeyStickArchetype(params, seed)`; that producer declares the stick family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeFieldHockeyStick.create` has no body work beyond `createFieldHockeyStickArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFieldHockeyStick.create` builds a field hockey stick standing on its head. `strikingCases.ts` case "sport-field-hockey-stick" checks that the stick is the rule's 1.05 m long with its head on the floor. `AutoMovieArchetypeStick.test.ts` checks that the stick selector's `fieldHockey` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeFootballFlag.ts#AutoMovieArchetypeFootballFlag.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeFootballFlag.create` delegates to `createFootballFlagArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeFootballFlag.create`, the path through `createFootballFlagArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFootballFlag.create` builds a flag-football flag that hangs from a belt socket. `carriedCases.ts` case "carried-football-flag" checks that the strip hangs down from its socket at the origin.

# src/models/sport/equipment/AutoMovieArchetypeGlove.ts#AutoMovieArchetypeGlove.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeGlove.create` evaluates `createGloveArchetype(params, seed)`; its producer supplies the glove declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeGlove.create`, the `createGloveArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGlove.create` builds a fielder's glove or a catcher's mitt to the rules' sizes. `trainingCases.ts` case "fielder-glove" checks that the glove is 13 in from tip to heel and 7 3/4 in wide, lies flat with its pocket on top, and takes the hand at its heel 6.5 in behind its middle. Case "catcher-mitt" checks that the mitt is 15 1/2 in from top to bottom.

# src/models/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGolfClub.create` only returns `createGolfClubArchetype(params, seed)`; the producer path declares the golf-club family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeGolfClub.create` reaches only `createGolfClubArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGolfClub.create` builds a driver, iron or putter soled on the ground. `strikingCases.ts` case "sport-golf-club-iron" checks that an iron drawn from seed 2 has its head soled on the ground and its shaft rising from the head's top.

# src/models/sport/equipment/AutoMovieArchetypeGolfTee.ts#AutoMovieArchetypeGolfTee.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeGolfTee.create` forwards directly to `createGolfTeeArchetype(params, seed)`; that producer declares the tee family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGolfTee.create` has no body work beyond `createGolfTeeArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGolfTee.create` builds a golf tee standing in the turf. `strikingCases.ts` case "sport-golf-tee" checks that a 21.4 mm tee rests on the turf with the ball's seat at that height.

# src/models/sport/equipment/AutoMovieArchetypeHammerThrow.ts#AutoMovieArchetypeHammerThrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeHammerThrow.create` delegates to `createHammerThrowArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeHammerThrow.create`, the path through `createHammerThrowArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHammerThrow.create` builds a men's or women's throwing hammer of head, wire and handle. `throwingCases.ts` case "throwing-hammer-men" checks that the rule's 1.215 m runs from the handle's inside to the head's far end, with the wire unbroken from the head's top to the handle. Case "throwing-hammer-women" checks the women's 1.195 m.

# src/models/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeHighJump.create` evaluates `createHighJumpArchetype(params, seed)`; its producer supplies the high-jump declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeHighJump.create`, the `createHighJumpArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHighJump.create` builds high jump or pole vault standards with a crossbar at a set height. `highJumpCases.ts` case "high-jump-2-m" checks that a 4 m, 30 mm crossbar tops 2 m up with each end lying on its standard. Case "pole-vault-4-m" checks that a 4.5 m bar lies 0.5 m beyond the zero line on pegs 4.3 m apart, clear of the standards. It also checks that the box socket is sunk 0.2 m with its stop board 0.224 m from the zero line.

# src/models/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeIceHockeyStick.create` only returns `createIceHockeyStickArchetype(params, seed)`; the producer path declares the stick family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeIceHockeyStick.create` reaches only `createIceHockeyStickArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeIceHockeyStick.create` builds an ice hockey stick with its blade forward of the heel. `strikingCases.ts` case "sport-ice-hockey-stick" checks that the stick is the rule's 1.63 m long and that the blade reaches 0.32 m forward from the heel. `AutoMovieArchetypeStick.test.ts` checks that the stick selector's `iceHockey` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeIceSkate.create` forwards directly to `createIceSkateArchetype(params, seed)`; that producer declares the skate family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeIceSkate.create` has no body work beyond `createIceSkateArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeIceSkate.create` builds an ice skate whose boot rides its runner. `glidingCases.ts` case "gliding-ice-skate" checks that the runner is the size guide's 0.263 m and the boot its 0.252 m, and that the runner stands on the ice.

# src/models/sport/equipment/AutoMovieArchetypeJavelin.ts#AutoMovieArchetypeJavelin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeJavelin.create` delegates to `createJavelinArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeJavelin.create`, the path through `createJavelinArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeJavelin.create` builds a men's or women's javelin gripped at its cord. `throwingCases.ts` case "throwing-javelin-men" checks that the men's javelin weighs the admission 0.8 kg and balances on the cord's middle, where the hand grips. Case "throwing-javelin-women" checks the women's 0.6 kg.

# src/models/sport/equipment/AutoMovieArchetypeKendoArmour.ts#AutoMovieArchetypeKendoArmour.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeKendoArmour.create` evaluates `createKendoArmourArchetype(params, seed)`; its producer supplies the kendo-armour declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeKendoArmour.create`, the `createKendoArmourArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeKendoArmour.create` builds a piece of kendo armour of a given `kind`. `strikingCases.ts` case "sport-kendo-armour-men" checks that the men helmet's shell spans its `width`, `height` and `depth`, and that the struck men site stands at the top of the shell.

# src/models/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLacrosseCrosse.create` only returns `createLacrosseCrosseArchetype(params, seed)`; the producer path declares the crosse family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLacrosseCrosse.create` reaches only `createLacrosseCrosseArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLacrosseCrosse.create` builds a lacrosse crosse standing on its scoop. `carriedCases.ts` case "carried-lacrosse-crosse" checks that the scoop is on the floor and that the shaft's foot stands at the head's own length, its `head` dimension. `AutoMovieArchetypeStick.test.ts` checks that the stick selector's `lacrosse` kind builds the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypeLandingMat.ts#AutoMovieArchetypeLandingMat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeLandingMat.create` forwards directly to `createLandingMatArchetype(params, seed)`; that producer declares the landing-mat family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeLandingMat.create` has no body work beyond `createLandingMatArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLandingMat.create` builds a high jump or pole vault landing mat. `vaultingCases.ts` case "vaulting-landing-mat-high-jump" checks that the high jump bed is the rule's 4 m long and 6 m wide and rests on the floor. Case "vaulting-landing-mat-pole-vault" checks that the pole vault layout with its front pads is 8 m long with a 6 m wide landing surface.

# src/models/sport/equipment/AutoMovieArchetypeLariat.ts#AutoMovieArchetypeLariat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLariat.create` delegates to `createLariatArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeLariat.create`, the path through `createLariatArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeLariat.create` builds a lariat whose loop runs through its hondo to the swinging hand. `carriedCases.ts` case "carried-lariat" checks that, for a 1.6 m loop and 1.2 m spoke, the hondo knot sits 0.8 m out at the loop's far side. It also checks that the spoke's end at the swinging hand lies the `spoke` dimension past the hondo's far face.

# src/models/sport/equipment/AutoMovieArchetypeOvalBall.ts#AutoMovieArchetypeOvalBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeOvalBall.create` evaluates `createOvalBallArchetype(params, seed)`; its producer supplies the oval-ball declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeOvalBall.create`, the `createOvalBallArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeOvalBall.create` builds a rugby or American football ball lying on its side. `ballCases.ts` case "ball-oval" checks that a 0.29 by 0.19 m rugby ball lies on the ground centred along X, is held round its middle, and has its top contact its height up over its middle. Cases "ball-oval-rugby-rule-1" to "-3" and "ball-oval-americanFootball-rule-1" to "-3" check each seed's length and girth within World Rugby Law 2's 280 to 300 mm and 580 to 620 mm and the NFL's 11 to 11.25 in and 21 to 21.25 in. `AutoMovieArchetypeBall.test.ts` checks that the ball selector's `rugby` and `americanFootball` kinds build the same body from seeds 1 and 7.

# src/models/sport/equipment/AutoMovieArchetypePoloMallet.ts#AutoMovieArchetypePoloMallet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePoloMallet.create` only returns `createPoloMalletArchetype(params, seed)`; the producer path declares the mallet family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypePoloMallet.create` reaches only `createPoloMalletArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePoloMallet.create` builds a polo mallet standing on its head. `carriedCases.ts` case "carried-polo-mallet" checks that a 1.3 m mallet has its head on the ground and its grip at the top, 1.3 m up.

# src/models/sport/equipment/AutoMovieArchetypeRacket.ts#AutoMovieArchetypeRacket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeRacket.create` forwards directly to `createRacketArchetype(params, seed)`; that producer declares the racket family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRacket.create` has no body work beyond `createRacketArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRacket.create` builds an upright racket of a given `kind`. `swungCases.ts` case "swung-tennis-racket" checks that a tennis racket rests at height zero, stands as tall as its `length`, and has its sweet spot half a head below the top.

# src/models/sport/equipment/AutoMovieArchetypeRelayBaton.ts#AutoMovieArchetypeRelayBaton.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeRelayBaton.create` delegates to `createRelayBatonArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeRelayBaton.create`, the path through `createRelayBatonArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRelayBaton.create` builds a relay baton gripped along its tube. `carriedCases.ts` case "carried-relay-baton" checks that the baton weighs at least the rule's 50 g and that its grip spans the whole tube.

# src/models/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeRunnerSled.create` evaluates `createRunnerSledArchetype(params, seed)`; its producer supplies the runner-sled declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeRunnerSled.create`, the `createRunnerSledArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRunnerSled.create` builds a steerable runner sled of a read model. `glidingCases.ts` case "gliding-runner-sled-54" checks that the Flexible Flyer 54 is 54 in long from deck to steering bar, weighs its 13 lb shipping weight, and has its deck's top 6.5 in above the snow.

# src/models/sport/equipment/AutoMovieArchetypeShot.ts#AutoMovieArchetypeShot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeShot.create` only returns `createShotArchetype(params, seed)`; the producer path declares the shot family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeShot.create` reaches only `createShotArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeShot.create` builds an athletics shot at its division's admission mass. `throwingCases.ts` cases "throwing-shot-men" and "throwing-shot-women" check that the men's shot weighs 7.26 kg and the women's 4 kg. `archetypeFamilies.test.ts` checks that the shot builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeSkateboard.create` forwards directly to `createSkateboardArchetype(params, seed)`; that producer declares the skateboard family's dimensions, parts, connections, joints, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSkateboard.create` has no body work beyond `createSkateboardArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSkateboard.create` builds a skateboard deck raised on two trucks until its wheels stand on the ground. `glidingCases.ts` case "gliding-skateboard" checks that a wheel stands on the ground and that the axles lie the read 15 in wheelbase apart. `archetypeFamilies.test.ts` checks that the board builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSki.create` delegates to `createSkiArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSki.create`, the path through `createSkiArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSki.create` builds an alpine ski with its boot stance. `glidingCases.ts` case "gliding-ski-163" checks that the ski is its listed 1.63 m long, that its base lies on the snow and that the boot's stance sits the maker's 20 mm behind centre. `archetypeFamilies.test.ts` checks that the ski builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeSnowboard.create` evaluates `createSnowboardArchetype(params, seed)`; its producer supplies the snowboard declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeSnowboard.create`, the `createSnowboardArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSnowboard.create` builds a snowboard resting on its base. `glidingCases.ts` case "gliding-snowboard" checks that the board is the read 1.54 m long from tip to tail and that its base rests on the floor, and the case checker holds the built board to a closed surface, its stated mass and its sites.

# src/models/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSphericalBall.create` only returns `createSphericalBallArchetype(params, seed)`; the producer path declares the ball family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeSphericalBall.create` reaches only `createSphericalBallArchetype` and its declaration/data helpers plus genuine model-compiler services such as `draw`, `derive`, `fits` and `compile`; no moved calculation sits there.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSphericalBall.create` builds a round sports ball of the chosen kind. `ballCases.ts` case "ball-spherical" checks that the ball rests on the ground, and `AutoMovieArchetypeBall.test.ts` checks that each of the ball selector's 17 round kinds builds the same body as this family from seeds 1 and 7. `AutoMovieArchetypeSphericalBall.test.ts` checks in "rests every kind on the ground with its top at its diameter" every kind at seeds 1 to 3, in "rebounds each ball dropped from its rule's height into its rule's rebound band" that a basketball, tennis, football and table-tennis ball at seeds 1 to 3, dropped from its rule's height, rises into that rule's rebound band, and in "carries an authored restitution and rolling resistance for a staged grounder, and none unread" the authored baseball contact and its absence by default.

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStick.create` forwards directly to `createStickArchetype(params, seed)`; that producer dispatches by stick kind to the family declarations and lets the model compiler compute the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStick.create` has no body work beyond `createStickArchetype(params, seed)`; its stick-kind dispatch and declaration helpers reach only cited data and genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStick.create` builds the chosen stick kind through that kind's own family. `AutoMovieArchetypeStick.test.ts` checks that every kind builds the same body as its own family from seeds 1 and 7 and that each kind's banded dimension at twice its maximum is refused by name; `strikingCases.ts` case "sport-stick-dispatch-ice-hockey" checks that the selected ice hockey stick is the rule's 1.63 m long with its blade 0.32 m forward of the heel.

# src/models/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSurfboard.create` delegates to `createSurfboardArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeSurfboard.create`, the path through `createSurfboardArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSurfboard.create` builds a surfboard carried by its rail. `glidingCases.ts` case "gliding-surfboard" checks that the board lies on its rail with its deck up, spans its length and width, and that the rail handle opens to the board's thickness. `archetypeFamilies.test.ts` checks that the board builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeTransitionRack.create` evaluates `createTransitionRackArchetype(params, seed)`; its producer supplies the transition-rack declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeTransitionRack.create`, the `createTransitionRackArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTransitionRack.create` builds a triathlon transition rack, a saddle bar on splayed legs. `implementCases.ts` case "implement-transition-rack" checks that the frames stand on the floor, that the saddle bar tops the bay at its height and runs the bay's length along X, and that the bar's surface faces up. `archetypeFamilies.test.ts` checks that the rack builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeVaultingPole.ts#AutoMovieArchetypeVaultingPole.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeVaultingPole.create` only returns `createVaultingPoleArchetype(params, seed)`; the producer path declares the pole family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeVaultingPole.create` reaches only `createVaultingPoleArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeVaultingPole.create` builds a pole-vault pole standing on its plant end. `vaultingCases.ts` case "vaulting-pole-305" checks that the pole is the series' 10 ft long and that its plant end stands on the floor. `archetypeFamilies.test.ts` checks that the pole builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWaterPoloBall.create` forwards directly to `createWaterPoloBallArchetype(params, seed)`; that producer declares the ball family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWaterPoloBall.create` has no body work beyond `createWaterPoloBallArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWaterPoloBall.create` builds a water polo ball that floats about its centre. `ballCases.ts` case "ball-water-polo" checks that the ball floats centred on the origin, is held round its centre with the grip closing on its diameter, and has its top contact a radius up. Cases "ball-water-polo-rule-1" to "-3" check each seed's circumference within the rules' 68 to 71 cm and its mass within 400 to 450 g. `archetypeFamilies.test.ts` checks that the ball builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypeCricketWicket.ts#AutoMovieArchetypeCricketWicket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCricketWicket.create` delegates to `createCricketWicketArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeCricketWicket.create`, the path through `createCricketWicketArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCricketWicket.create` builds a cricket wicket of three stumps. `strikingCases.ts` case "sport-cricket-wicket" checks that the stumps' outer edges stand 9 in apart and that their tops are 28 in above the ground.

# src/models/sport/field/AutoMovieArchetypeFieldGoal.ts#AutoMovieArchetypeFieldGoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeFieldGoal.create` evaluates `createFieldGoalArchetype(params, seed)`; its producer supplies the field-goal declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeFieldGoal.create`, the `createFieldGoalArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeFieldGoal.create` builds a framed goal of the chosen code. `fieldCases.ts` case "field-football-goal" checks that the football mouth is 7.32 m between the posts and 2.44 m from the ground to the bar, and `AutoMovieArchetypeGoal.test.ts` checks that each of the goal selector's five framed kinds builds the same body as this family from seeds 1 and 7.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.create` only returns `createGoalArchetype(params, seed)`; the producer path declares the goal family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeGoal.create` reaches only `createGoalArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.create` builds the chosen goal or net kind through that kind's own family. `AutoMovieArchetypeGoal.test.ts` checks that every kind builds the same body as its own family from seeds 1 and 7 and that each kind's banded dimension at twice its maximum is refused by name; `fieldCases.ts` case "field-volleyball-net-men" checks that the selected men's net tops 2.43 m above the floor and spans the FIVB's 9.50 to 10 m.

# src/models/sport/field/AutoMovieArchetypeHurdle.ts#AutoMovieArchetypeHurdle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHurdle.create` forwards directly to `createHurdleArchetype(params, seed)`; that producer declares the hurdle family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHurdle.create` has no body work beyond `createHurdleArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHurdle.create` builds a track hurdle set to its race's height and refuses a height its race does not set. `hurdleCases.ts` case "hurdle-men-110-m" checks that the top bar's top stands the race's height above the track, centred and as wide as drawn, that each upright meets the bar's end and underside on a grounded foot running back from the runner, and that the bar's grip faces the runner along the bar with the bar's depth as its opening; case "hurdle-height-off-the-race" checks the height refusal.

# src/models/sport/field/AutoMovieArchetypeIcePatch.ts#AutoMovieArchetypeIcePatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeIcePatch.create` delegates to `createIcePatchArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeIcePatch.create`, the path through `createIcePatchArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeIcePatch.create` builds a slab of ice with its surface at the floor. `fieldCases.ts` case "field-ice-patch" checks that the ice surface lies at local Y zero, that the slab extends down by its thickness and that the ice spans its width across and its length along Z.

# src/models/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeJumpPit.create` evaluates `createJumpPitArchetype(params, seed)`; its producer supplies the jump-pit declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeJumpPit.create`, the `createJumpPitArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeJumpPit.create` builds a take-off board and sand pit flush with the runway. `jumpPitCases.ts` case "jump-pit-10-m" checks that the board's far edge is on the take-off line, 0.20 m deep and 1.22 m across, that board and sand are flush with the runway, that the sand starts the gap beyond the line, ends at the pit's reach and is 2.8 m wide on the runway's line, and that both surfaces span their parts. `archetypeFamilies.test.ts` checks that the pit builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePoolEdge.create` only returns `createPoolEdgeArchetype(params, seed)`; the producer path declares the pool-edge family's dimensions, parts, connections, joints, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypePoolEdge.create` reaches only `createPoolEdgeArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePoolEdge.create` builds a pool's deck edge and wall. `fieldCases.ts` case "field-pool-edge-deck" checks that the water line is 0.3 m below the deck and that the wall drops 1.35 m past the water to the pool's floor. `AutoMovieArchetypePoolEdge.test.ts` checks against World Aquatics FR 2.3 to 2.7 that the rest ledge tops 1.2 m under the water and stands its width out from the wall, that only a starting platform has a platform, front and backstroke grip, that the front lies on the 10 degree top half its 0.5 m size ahead of the platform's middle inside the wall's line, that the pedestal's top middle meets the top's underside, and that the grip hangs at its height above the water within the wall. `archetypeFamilies.test.ts` checks that the edge builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypePoolWater.ts#AutoMovieArchetypePoolWater.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePoolWater.create` forwards directly to `createPoolWaterArchetype(params, seed)`; that producer declares the pool-water family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePoolWater.create` has no body work beyond `createPoolWaterArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePoolWater.create` builds a pool's water sheet. `AutoMovieArchetypePoolWater.test.ts` checks that the one-part sheet lays its water surface at local Y zero with the given width and length, that a seed draws both spans inside their bands and keeps the given id, that the measured sheet lies level, the given width by the given length centred on the origin, every triangle facing up, under a translucent blended material, and that a width of 0 or a length of 100 m is refused; `archetypeFamilies.test.ts` checks the band extremes and the seeded default.

# src/models/sport/field/AutoMovieArchetypePuttingGreen.ts#AutoMovieArchetypePuttingGreen.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePuttingGreen.create` delegates to `createPuttingGreenArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePuttingGreen.create`, the path through `createPuttingGreenArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePuttingGreen.create` builds a putting green with its cup. `fieldCases.ts` case "field-putting-green" checks that the cup bottoms 4 in below the green and that the hole is 4.25 in across. `AutoMovieArchetypePuttingGreen.test.ts` checks that the measured turf lies level with the green, the drawn side square, and that the green's surface has that size.

# src/models/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeRaceRail.create` evaluates `createRaceRailArchetype(params, seed)`; its producer supplies the race-rail declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeRaceRail.create`, the `createRaceRailArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRaceRail.create` builds a racecourse rail on posts round a lap. `raceRailCases.ts` case "race-rail-150-m-turns" checks that the rail's line stands its set height above the ground, that the first post's foot starts the lap on the ground under the start, that the two straights stand two turn radii apart and that a post is twice its radius through. `archetypeFamilies.test.ts` checks that the rail builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStartingBlock.create` only returns `createStartingBlockArchetype(params, seed)`; the producer path declares the starting-block family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeStartingBlock.create` reaches only `createStartingBlockArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStartingBlock.create` builds a sprint starting block, a rail carrying two foot plates. `fieldCases.ts` case "field-starting-block" checks that the rail runs back on the track from its front end at the origin, that the front and rear plates stand against its left and right sides with their feet on its top and the spacing apart, and that both faces lean back by the set angle and stay parallel. `archetypeFamilies.test.ts` checks that the block builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypeStartingGate.ts#AutoMovieArchetypeStartingGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeStartingGate.create` forwards directly to `createStartingGateArchetype(params, seed)`; that producer declares the gate family's dimensions, parts, repeats, connections, joints, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStartingGate.create` has no body work beyond `createStartingGateArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStartingGate.create` builds a horse-racing starting gate of repeated stalls whose front leaves open together. `startingGateCases.ts` case "starting-gate-3-stalls" checks that three stalls lie a pitch apart about the origin's line, each as deep as the gate and half its depth behind the front, with one stall's mass per stall; case "starting-gate-doors-open-together" checks that every front leaf opens with the first while a rear door stays shut; cases "starting-gate-stalls-not-a-count" and "starting-gate-too-many-stalls" check the stall-count refusals.

# src/models/sport/field/AutoMovieArchetypeThrowingCircle.ts#AutoMovieArchetypeThrowingCircle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeThrowingCircle.create` delegates to `createThrowingCircleArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeThrowingCircle.create`, the path through `createThrowingCircleArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeThrowingCircle.create` builds a throwing circle or a javelin arc. `fieldCases.ts` case "field-throwing-circle-shot" checks that the circle stands its line above the floor with its surface spanning the inside diameter, and case "field-throwing-circle-javelin" checks that the runway ends at the origin on the arc's middle with the arc as wide as the runway and as deep as its radius. `archetypeFamilies.test.ts` checks that the circle builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/field/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeWaterPoloGoal.create` evaluates `createWaterPoloGoalArchetype(params, seed)`; its producer supplies the water-polo-goal declaration with its net repeats and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeWaterPoloGoal.create`, the `createWaterPoloGoalArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWaterPoloGoal.create` builds a floating water polo goal with its net. `fieldCases.ts` case "field-water-polo-goal" checks that the mouth is 3 m between the posts and that the bar stands 0.90 m above the water. `AutoMovieArchetypeWaterPoloGoal.test.ts` checks against World Aquatics 20.4.2 that the posts and bar are 0.075 m square, that the mouth's aperture is 3 m by 0.90 m, that the frame's front lies on the goal line with the pocket at least 0.30 m behind it, and that each post's float spans the water line. `archetypeFamilies.test.ts` checks that the goal builds the same sound body from seeds 1 to 3, builds at its band extremes and refuses each dimension outside its band by name.

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.iceHockey

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStick.IProducers.iceHockey` is a type-only producer signature; the runtime `PRODUCERS` binding returns `AutoMovieArchetypeIceHockeyStick.create`, which delegates the stick declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStick.IProducers.iceHockey` signature has no body, and its runtime binding directly names `AutoMovieArchetypeIceHockeyStick.create`; it hides no calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStick.IProducers.iceHockey` producer resolves to `AutoMovieArchetypeIceHockeyStick.create`. `AutoMovieArchetypeStick.test.ts` checks that the `iceHockey` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `strikingCases.ts` case "sport-ice-hockey-stick" checks the stick's rule 1.63 m length and its blade reaching 0.32 m forward of the heel.

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.fieldHockey

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStick.IProducers.fieldHockey` types the field-hockey stick producer; the runtime `PRODUCERS` getter returns `AutoMovieArchetypeFieldHockeyStick.create` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStick.IProducers.fieldHockey` interface member contains no implementation, and its runtime value is simply `AutoMovieArchetypeFieldHockeyStick.create`; no hidden calculation exists here.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStick.IProducers.fieldHockey` producer resolves to `AutoMovieArchetypeFieldHockeyStick.create`. `AutoMovieArchetypeStick.test.ts` checks that the `fieldHockey` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `strikingCases.ts` case "sport-field-hockey-stick" checks the stick's rule 1.05 m length with its head on the floor.

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.lacrosse

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStick.IProducers.lacrosse` describes the lacrosse-stick producer callback, with the runtime `PRODUCERS` entry returning `AutoMovieArchetypeLacrosseCrosse.create`, whose declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStick.IProducers.lacrosse` declaration is callable type metadata only and resolves to `AutoMovieArchetypeLacrosseCrosse.create`; it adds no body or hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStick.IProducers.lacrosse` producer resolves to `AutoMovieArchetypeLacrosseCrosse.create`. `AutoMovieArchetypeStick.test.ts` checks that the `lacrosse` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `carriedCases.ts` case "carried-lacrosse-crosse" checks that the scoop lies on the floor and the shaft's foot stands at the head's own length, its `head` dimension.

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.cricketBat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStick.IProducers.cricketBat` states the cricket-bat producer type, while `PRODUCERS.cricketBat` returns `AutoMovieArchetypeCricketBat.create` and leaves model computation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStick.IProducers.cricketBat` member has no function body; its runtime getter returns `AutoMovieArchetypeCricketBat.create` directly, so no computation is hidden in the signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStick.IProducers.cricketBat` producer resolves to `AutoMovieArchetypeCricketBat.create`. `AutoMovieArchetypeStick.test.ts` checks that the `cricketBat` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `strikingCases.ts` case "sport-cricket-bat" checks that the bat stands at the Law's length on its blade's toe with the blade cut at the Law's width.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.footballGoal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.footballGoal` declares the football-goal producer signature and its `PRODUCERS` getter returns `AutoMovieArchetypeFieldGoal.create`, which supplies the goal declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.footballGoal` signature has no body and its runtime binding is `AutoMovieArchetypeFieldGoal.create`; no calculation is hidden here.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.footballGoal` producer resolves to `AutoMovieArchetypeFieldGoal.create` with the football code. `AutoMovieArchetypeGoal.test.ts` checks that the `footballGoal` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `fieldCases.ts` case "field-football-goal" checks the 7.32 m by 2.44 m mouth.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal` types the field-hockey goal producer and its runtime `PRODUCERS` entry returns `AutoMovieArchetypeFieldGoal.create` for compiler resolution.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal` member is only an interface signature; its runtime value comes from `AutoMovieArchetypeFieldGoal.create`, adding no calculation body.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal` producer resolves to `AutoMovieArchetypeFieldGoal.create` with the field hockey code. `AutoMovieArchetypeGoal.test.ts` checks that the `fieldHockeyGoal` kind builds the same body as `AutoMovieArchetypeFieldGoal.create({ kind: "fieldHockeyGoal" })` from seeds 1 and 7 and refuses its banded dimensions at twice their maxima.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.iceHockeyGoal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.iceHockeyGoal` states the ice-hockey goal producer type, and the runtime `PRODUCERS` getter returns `AutoMovieArchetypeFieldGoal.create`, whose declaration the model compiler computes.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.iceHockeyGoal` declaration contains no implementation body; its runtime getter simply returns `AutoMovieArchetypeFieldGoal.create`, so no hidden calculation belongs to it.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.iceHockeyGoal` producer resolves to `AutoMovieArchetypeFieldGoal.create` with the ice hockey code. `AutoMovieArchetypeGoal.test.ts` checks that the `iceHockeyGoal` kind builds the same body as `AutoMovieArchetypeFieldGoal.create({ kind: "iceHockeyGoal" })` from seeds 1 and 7 and refuses its banded dimensions at twice their maxima.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.lacrosseGoal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.lacrosseGoal` types the lacrosse-goal producer callback, while `PRODUCERS.lacrosseGoal` binds it to `AutoMovieArchetypeFieldGoal.create` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.lacrosseGoal` member has no function body; its runtime getter directly returns `AutoMovieArchetypeFieldGoal.create`, so no moved or hidden calculation is present.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.lacrosseGoal` producer resolves to `AutoMovieArchetypeFieldGoal.create` with the lacrosse code. `AutoMovieArchetypeGoal.test.ts` checks that the `lacrosseGoal` kind builds the same body as `AutoMovieArchetypeFieldGoal.create({ kind: "lacrosseGoal" })` from seeds 1 and 7 and refuses its banded dimensions at twice their maxima.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.handballGoal

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.handballGoal` declares the handball-goal producer callback type, and its runtime `PRODUCERS` binding returns `AutoMovieArchetypeFieldGoal.create` to the caller.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.handballGoal` signature is type metadata with no body; its runtime binding is the public `AutoMovieArchetypeFieldGoal.create` factory, so it hides no calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.handballGoal` producer resolves to `AutoMovieArchetypeFieldGoal.create` with the handball code. `AutoMovieArchetypeGoal.test.ts` checks that the `handballGoal` kind builds the same body as `AutoMovieArchetypeFieldGoal.create({ kind: "handballGoal" })` from seeds 1 and 7 and refuses its banded dimensions at twice their maxima.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.basketballHoop

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.basketballHoop` types the basketball-hoop producer; the runtime `PRODUCERS` getter returns `AutoMovieArchetypeBasketballHoop.create`, which supplies its family declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.basketballHoop` member is only a callable interface signature, and its runtime value is `AutoMovieArchetypeBasketballHoop.create`; no calculation path is added by it.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.basketballHoop` producer resolves to `AutoMovieArchetypeBasketballHoop.create`. `AutoMovieArchetypeGoal.test.ts` checks that the `basketballHoop` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `fieldCases.ts` case "field-basketball-hoop" checks that the ring's clear opening faces up.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.volleyballNet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.volleyballNet` declares the volleyball-net producer callback type, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeVolleyballNet.create` for compiler evaluation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.volleyballNet` declaration has no body; its runtime binding simply names `AutoMovieArchetypeVolleyballNet.create`, so no hidden calculation belongs to this signature.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.volleyballNet` producer resolves to `AutoMovieArchetypeVolleyballNet.create`. `AutoMovieArchetypeGoal.test.ts` checks that the `volleyballNet` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `courtCases.ts` case "court-volleyball-net" checks the FIVB's 2.43 m men's net top, its 9.50 to 10 m span and each post grip spanning its post's height.

# src/models/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.tennisNet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeGoal.IProducers.tennisNet` types the tennis-net producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeTennisNet.create`, whose declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGoal.IProducers.tennisNet` interface member contains no implementation and its runtime getter returns `AutoMovieArchetypeTennisNet.create`; no calculation or helper body is hidden in it.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeGoal.IProducers.tennisNet` producer resolves to `AutoMovieArchetypeTennisNet.create`. `AutoMovieArchetypeGoal.test.ts` checks that the `tennisNet` kind builds the same body as that family from seeds 1 and 7 and refuses its banded dimensions at twice their maxima, and `fieldCases.ts` case "field-tennis-net" checks that the panels span the posts 0.914 m outside the doubles court and top at the 0.914 m centre height.