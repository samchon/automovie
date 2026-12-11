# src/motion/IAutoMovieMotionHumanPlay.ts#IAutoMovieMotionHumanPlay

## @evidence contracts/development/common.md#meaningful-documentation

The contract names the instrument and the note score. Strums use score-relative seconds. A pedal uses action-relative seconds, and the duration bounds recovery.

## @evidence contracts/development/design.md#principled-representation

The existing voicing contract owns note assignments. The support option is a discriminated choice for a fretted instrument. Preparation checks instrument kind, free hands, displayed body attachment, and the geometry of each support.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The action reuses instrument, note, strum and foot-pedal input types from their command owners. Its support binds already-staged prop material to one playing posture.

# src/motion/IAutoMovieMotionHumanPlay.ts#IAutoMovieMotionHumanPlay.ISupport

## @evidence contracts/development/common.md#meaningful-documentation

The lap and strap variants identify two physical ways for the guitar to ride the player's body.

## @evidence contracts/development/design.md#principled-representation

A lap support requires a seated upper-leg attachment and a finite rim. A strap requires a chest attachment, a shoulder bearing and two point pairs. The prepared action verifies each variant's displayed placement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union exposes the material addresses and body side the solver needs.

# src/motion/IAutoMovieMotionHumanPlay.ts#IAutoMovieMotionHumanPlay.ILap

## @evidence contracts/development/common.md#meaningful-documentation

The side selects the thigh. The site identifies the lower-rim face, with +Y facing out.

## @evidence contracts/development/design.md#principled-representation

The law checks the current seated base, wear custody, and contact of the finite rim with the measured thigh exterior.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The instrument supplies its own site geometry and the player supplies a body, so the caller names only the thigh and site.

# src/motion/IAutoMovieMotionHumanPlay.ts#IAutoMovieMotionHumanPlay.IStrap

## @evidence contracts/development/common.md#meaningful-documentation

A worn strap bears at its named shoulder face and connects by two named anchors.

## @evidence contracts/development/design.md#principled-representation

Preparation requires chest custody of both objects, resolves the shoulder material, and requires coincidence of the paired ends at film scale.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The action connects existing model affordances and wear attachment.

# src/motion/IAutoMovieMotionHumanPlay.ts#IAutoMovieMotionHumanPlay.IAnchor

## @evidence contracts/development/common.md#meaningful-documentation

An anchor pairs one named instrument site with one named strap end.

## @evidence contracts/development/design.md#principled-representation

The preparation reads both material sites, verifies their world distance, and requires two distinct pairs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The endpoint declarations use existing affordance names and dimensions provided by their models.
