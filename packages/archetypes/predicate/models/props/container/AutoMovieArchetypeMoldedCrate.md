# src/models/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`create` calls `createMoldedCrateArchetype.ts`, which declares the floor, rims, ribs repeated along courses, optional sills and posts, the `inside` support and grips, and its draw from `drawScenicContainer`. The crate cases of the four case files call it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Sizes are measure relations of `width`, `height` and `depth` with the `build` shares, and rib places are left to courses. Two constraint rows bound the hand holds for the compiler to check. No search, solve or sampled curve was found.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeMoldedCrate.test.ts` reads twelve end ribs, six side ribs, their different heights, a 25 mm sill, 80 mm opening, 30 mm rail, custom color, 20 mm grip aperture and 120 mm hold length. Turning the floor 90 degrees around Y moves all four grips with it, directs the rail along +X and keeps the palm below. In the 300 mm specimen, omitting the hand openings removes the two posts, two sills and all four grip sites. The side ribs grow from 179 to 234 mm. Both builds retain the 36 mm floor and preserve physical results under high detail.

The focused Archetypes run passed 19 cases at `85bc514277b` with shared edits on 2026-12-30 at 13:04:21 KST. At `4b6da170f2d` with shared edits at 13:07:18 KST, 10 selected cases passed in `listArchetypeCases.test.ts` and `propDetails.test.ts`. They check the published size, opening and sill crossings, the floor, detail and rejection of a missing height, low rim and short side. The full Archetypes unit run remains outstanding.

- satisfied: false

# src/models/props/container/AutoMovieArchetypeMoldedCrate.ts#AutoMovieArchetypeMoldedCrate.part

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`declareMoldedCratePart.ts` declares an open box of pieces dressed with ribs, its box sites and the four optional grips. No computed or stiff stand-in was found.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Wall, floor and grip places are measure relations of the stated sizes, and the compiler weighs the ribbed walls from an estimated density. No search, solve or sampled curve was found.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeMoldedCrate.part.test.ts` reads the published size, mass and four grips, and the mass of a crate with a stated width.

`src/models/props/container/containerMeasures.test.ts#a crate without hand holds loses all four grips and keeps its stated size and mass` passed on the `20ec685e028` working tree on 2026-12-30. Removing the four holds kept the other sites, 0.5 by 0.3 by 0.4 m bounds, 36 mm floor and 2.3 kg tare. The front left grip on the fitted crate lay at (0.238, 0.285, 0.135) m. The public `IPartParams` exposes no drawing override. `declareMoldedCratePart` selects `PROP_DETAILS.moldedCrate`.

`AutoMovieArchetypeMoldedCrate.part.test.ts#changing the shorter crate side changes the wall thickness on both rails` switches the shorter side from width to depth. The four grips lie 12 or 15 mm inside the wall faces and face down along the two rails. Removing them leaves the same weight, center and support frames. `assertPartDualDetail` checks the finished surfaces and physical results with and without grips. The focused Archetypes run passed 19 cases at `85bc514277b` with shared edits on 2026-12-30 at 13:04:21 KST. The full Archetypes unit run remains outstanding.

- satisfied: false
