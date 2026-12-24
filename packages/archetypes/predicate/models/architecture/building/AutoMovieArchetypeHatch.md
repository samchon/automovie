# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four curbs and a hinged cover form the maker's hatch or one of the author's own size. The maker's mass is drawn or fixed inside its band, and a hatch of another size needs its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The curbs' outer length is the opening plus two walls. The cover lies on the compiled curb and turns by the stated opening angle.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hatch case leaves 30 by 36 inches clear with the cover on the curbs. Another builds a smaller hatch, opens it square and sees the cover stand up by its own width, and one without a mass is reported. `openingModels.test.ts` hinges the cover at the curb's outer top edge and passes the opening at the ladder's side. These tests have not run since the source changed.

- satisfied: false
