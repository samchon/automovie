# src/models/props/equipment/AutoMovieArchetypeClinicalMedical.ts#AutoMovieArchetypeClinicalMedical.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Six kinds each declare their own parts and places, a sliding plunger and a pressed key. The stethoscope's tube in `clinical-medical/declareStethoscope.ts` is a stiff rod, so it cannot go round a nape. The roll in `declareBandageRoll.ts` does not unwind and the stretcher in `declareStretcher.ts` does not fold. The tube needs a rod that bends under its weight and supports, the roll a cloth that winds off.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Parts are placed by sums and shares of the author's measures, and the stethoscope's spring runs between the middles of its arms. The sixteen `constraints` in `clinical-medical/createClinicalMedicalArchetype.ts` restate by hand how the parts fit together. A general check that refuses parts which meet or miss each other replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Every kind is built in two sizes. The drawn seal stays in the barrel, the cap is open over the needle and closed before its point, and a stretcher grip is clear of the canvas. The thumb's place stays on the drawn plunger and on the pressed key. Impossible sizes and another kind's measure are refused by reason. These tests have not run since the source changed.

- satisfied: false
