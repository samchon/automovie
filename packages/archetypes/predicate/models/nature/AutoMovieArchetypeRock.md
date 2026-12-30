# src/models/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`create` calls `createRockArchetype.ts`, which declares one sphere or seeded `stone` solid, its density, its sites by `align`, `farthest` and `cast`, and a truncation drawing for high detail. `placedSupport.test.ts` of Motions places it as a prop.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The radius and density are measure relations, and the compiler builds the seeded hull and finds `top` and `side` on it. No search, solve or sampled curve was found.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRock.test.ts` cobble case checks a 120 mm sphere at specific gravity 2.7, its mass, color, aperture and all three contacts at both detail levels. Concrete support produces the missing friction warning. The boulder case varies eight and sixteen corners, measures all three spans and compares the physical results under the high-detail drawing.

With one outline and a 160 mm diameter, changing specific gravity from 2.5 to 3 increased mass by 20% without moving the contacts. At 640 mm the contacts scaled by four and the mass by 64. A different outline moved the side contact. The focused Archetypes run passed 19 cases at `85bc514277b` with shared edits on 2026-12-30 at 13:04:21 KST. At 13:04:39 KST on the same working tree, the Motions case `placedSupport.test.ts#leaves no stock interior or outdoor piece floating or sunk` passed with an irregular boulder. Both packages still need their full unit suites on the revised files.

- satisfied: false

# src/models/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.part

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`part` delegates to its own `declareRockPart`: one ball, seeded `stone`, box or eight-sided tube that weighs by its density, with `grip`, `top` and `side` sites, in metres and kilograms. The compiler builds the seeded hull from the digits.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The seeded stone still places its side at half the bounding depth. Verify its contact on the hull before accepting the site.

At `85bc514277b` with shared edits on 2026-12-30 at 13:02:34 KST, `AutoMovieArchetypeRock.test.ts#switching a slab to a ball drops the slab's grip length and height` found a 120 mm grip on a 200 mm ball. The inactive `breadth` still set the span in `declareRockPart.ts`. `declareRockPart.ts` now sets depth from the diameter for a ball. At 13:04:21 KST on the same working tree, the comparison passed with the revised declaration. The full Archetypes suite remains outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The slab-to-ball test compares the grip, weight and extent with an independently declared ball. Seeded contact placement and the full Archetypes suite still need verification.

- satisfied: false
