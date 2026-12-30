# src/models/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The chosen cuts remain separate layers in dressing order with their own support and the requested coverage regions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cut declares measures and seam constraints. The dressing compiler evaluates coverage, stretch and clearance.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeUnderwear.test.ts` checks opening geometry, dimensions, coverage requests and invalid supports. `src/models/garment/AutoMovieArchetypeUnderwear.test.ts#sews each measured half of the cross seam from the held waist to the fork` calls `draft` with three front lengths at a fixed total. It checks the four centre edges against their reduced front and back lengths below the held waist and verifies that opposite stitch points share particles. The six-file filter on `89f0d2fc463` with local revisions reported 27 passes and 40 skips, then timed out during shutdown. It gives no clean exit or whole-fit verdict. Archetypes must verify free rims and all six skin and cloth clearances in CI with the same patch and sports set on both 0.27 m and 0.25 m trunks. These synthetic trunks provide no evidence of anatomical coverage. The local filter for `fits the patched sports set on separate legs at a depth share of %s` on `018df2b6652` with the current cuts reached the time limit without a verdict. Archetypes must check both depth shares in CI. The Human wearer cases remain separate.

Website job `162914100458` at `9f7fcf71eda` reported uncovered pelvis on all six builds, uncovered chest on all three tops and a collapsed or overstretched triangle on one top. The job preceded the shaped fork, measured shoulder projection and changes to the jersey. `src/models/garment/AutoMovieArchetypeUnderwear.test.ts#walks the close sports cut from its own held level for waist $waist` checks the six reported sets of measures with the revised cut. Each centre seam follows its half of the tape from the held waist, both legs stay open and each top keeps the armhole depth independent of the width reduction. These six cases passed in a local group of 15 on `018df2b6652` with working changes at 09:39:32 KST on December 30. The cut does not establish coverage. The six dressed Website scenes still need a full fit check.

Website job `162937802707` at `553ea49aa54` failed on the same six people with the earlier cut and jersey. Between 0.0174 and 0.0502 m² of each pelvis stayed uncovered. The top left the chest uncovered on `hana`, `olivia` and `imani`. The draft also refused the tops of `hana` and `olivia` at `measures.shoulderToShoulder`, because it compared the shoulder tape along the slope with the chest width across a flat chart. `declareBra` now projects the tape down the measured slope first. The top of `imani` collapsed with one shoulder seam still 0.40 m apart. Its flat starting placement is the suspected cause, and the Website now passes the trunk ring so that the panels start round the body. No failure in that log has been traced to a body. Whether the revised cut covers these people is unproven until Archetypes has a passing fit of all six.

- satisfied: false

# src/models/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bra band and both lower waistbands expose ordered ports independently of wearer support. The front ports of boxer briefs include the side pieces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The block groups existing stitch lines and leaves their length, stretch and sewing to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeUnderwear.test.ts` covers the SDK contract. The stretch panel case joins the bra to both lower cuts in separate assemblies. It checks that only the neck, armholes and two legs stay open with no waistband hold.

`src/models/garment/AutoMovieArchetypeUnderwear.test.ts#joins either lower cut to a bra through four stretch panels without an open waist` calls `block` for all three cuts. It passed together with three cases in `src/models/garment/AutoMovieArchetypeUnderwear.upper.test.ts`, five in `src/models/garment/AutoMovieArchetypeUnderwear.lower.test.ts` and the six measured sets on `018df2b6652` with working changes at 09:39:32 KST on December 30. The checks cover the mirrored band, independent leg supports, gusset and common waist.

Unit job `162719699571` passed all 9,175 Archetypes tests at `3697a12c2d5`. Archetypes must repeat the full suite for `AutoMovieArchetypeUnderwear.block` with the revisions to `src/models/garment/AutoMovieArchetypeUnderwear.ts` and `src/internal/underwear/declareBoxerBriefs.ts`.

- satisfied: false
