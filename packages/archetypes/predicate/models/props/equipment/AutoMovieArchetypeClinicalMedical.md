# src/models/props/equipment/AutoMovieArchetypeClinicalMedical.ts#AutoMovieArchetypeClinicalMedical.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Six kinds each declare their own parts and places, a sliding plunger and a pressed key. The stethoscope's tube is a stiff rod, the bandage does not unwind and the stretcher does not fold. They need a rod that bends under its weight and its supports, a cloth that winds off and a cloth that bears a load; `declareStethoscope.ts`, `declareBandageRoll.ts` and `declareStretcher.ts` mark the places.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Parts are placed by sums and shares of the author's measures, and the stethoscope's spring runs between the middles of its arms. Chestpiece, yoke, arms, barrel wall, hub, marks, cap, cover, window, key, nose, sleeves, spreaders, feet and grips are inputs of a build for each kind with authored defaults. A relation keeps the drawn seal in the barrel. Fifteen constraints in `createClinicalMedicalArchetype.ts` keep a kind's own parts in order by sums that are particular to it, and leave when a general check reports the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Every kind is built in two sizes. The drawn seal stays in the barrel, the cap is open over the needle and closed before its point, and a stretcher grip is clear of the canvas. The thumb's place stays on the drawn plunger and on the pressed key. Impossible sizes and another kind's measure are reported by reason. Five kinds are also built to an author's own build. These tests have not run since the source changed.

- satisfied: false
