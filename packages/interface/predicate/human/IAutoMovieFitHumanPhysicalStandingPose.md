# src/human/IAutoMovieFitHumanPhysicalStandingPose.ts#IAutoMovieFitHumanPhysicalStandingPose.IResult

## @evidence contracts/development/common.md#meaningful-documentation

A fit returns its owned targets and metre residual. A refused fit retains its typed geometry failures and residual when one is measured.

## @evidence contracts/development/design.md#principled-representation

Success admits all targets only after the standing contact, joint limits and balance checks. The declared failure fallback cannot expose fitted targets.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The physics benchmark and pose callers read geometry conditions and the same measured residual through one SDK result.

# src/human/IAutoMovieFitHumanPhysicalStandingPose.ts#IAutoMovieFitHumanPhysicalStandingPose.IFitted

## @evidence contracts/development/common.md#meaningful-documentation

The result holds world motor targets and a residual in metres.

## @evidence contracts/development/design.md#principled-representation

The standing fitter admits native anchors, travel and support before returning these accepted targets.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The consumer has the transforms needed to seed the solver and the measure from that run.

# src/human/IAutoMovieFitHumanPhysicalStandingPose.ts#IAutoMovieFitHumanPhysicalStandingPose.IUnresolved

## @evidence contracts/development/common.md#meaningful-documentation

The fallback holds a measured residual when a fit reached measurement.

## @evidence contracts/development/design.md#principled-representation

The optional residual distinguishes prefit input refusal from an attempted solve.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The fallback preserves evidence from the attempted fit without introducing provisional motor targets.

# src/human/IAutoMovieFitHumanPhysicalStandingPose.ts#IAutoMovieFitHumanPhysicalStandingPose.Refusal

## @evidence contracts/development/common.md#meaningful-documentation

The closed strings identify the input, support, fit, anchor, joint or balance condition.

## @evidence contracts/development/design.md#principled-representation

Each member describes the existing standing fit condition checked before publication.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The strings classify errors without adding a separate result shape.

# src/human/IAutoMovieFitHumanPhysicalStandingPose.ts#IAutoMovieFitHumanPhysicalStandingPose.IError

## @evidence contracts/development/common.md#meaningful-documentation

The error retains the standing fit condition and its structured geometry fields.

## @evidence contracts/development/design.md#principled-representation

The reason narrows the shared geometry error to the fitting conditions its producer admits.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Consumers can branch on a standing-specific reason and still read standard error fields.
