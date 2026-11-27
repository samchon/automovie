# src/human/generation/foot/IAutoMovieHumanFootInterim.ts#IAutoMovieHumanFootInterim.IAnkleSource

## @evidence contracts/development/common.md#meaningful-documentation

A real leg-family ankle capability, without claiming that its upper parent is already complete.

## @evidence contracts/development/design.md#principled-representation `ankleStation`: Original physical ankle station, calibration mm. `source`: Same retained distal authority with an explicit full-parent resolver.

Required fields are `ankleStation`, `source`; callers supply the complete record.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Read by AutoMovieHumanFootInterim.prepare.

# src/human/generation/foot/IAutoMovieHumanFootInterim.ts#IAutoMovieHumanFootInterim.IDefinition

## @evidence contracts/development/design.md#principled-representation

Makes the actual foot's heel, axis and regional supports the source for every toe. `foot`: The actual foot builder input, including its shared regional support datum. `definition`: Same final original read by the attachments, metric owner and production loft. `toes`: Hallux first, each with its actual generated attachment and walk.

Does not recover placement from a generated course or reuse the old skeletal foot's different yaw and origin. Required fields are `foot`, `definition`, `toes`, `diagnostics`; callers supply the complete record.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Owns one foot input and five explicit attachment records. Returned by AutoMovieHumanFootInterim.define.

## @evidence contracts/development/common.md#meaningful-documentation

Describes the foot input and five toe sources before loft construction. The toes share the foot's floor frame and metatarsal support origin. Their attachments describe skin sources.

# src/human/generation/foot/IAutoMovieHumanFootInterim.ts#IAutoMovieHumanFootInterim.IPrepared

## @evidence contracts/development/common.md#meaningful-documentation

Shared local source controls and child inputs; actual parent publication stays an explicit method.

## @evidence contracts/development/design.md#principled-representation `controls`: Same original scalar/frame controls consumed by the foot and its toe contacts.

Required fields are `controls`; callers supply the complete record.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Returned by AutoMovieHumanFootInterim.prepare. Also types AutoMovieHumanFootInterim.shared, AutoMovieHumanLegSources.foot.

# src/human/generation/foot/IAutoMovieHumanFootInterim.ts#IAutoMovieHumanFootInterim.DefineArgs

## @evidence contracts/development/common.md#meaningful-documentation

Gives the inputs for explicit publication of the original foot definition through AutoMovieHumanFootInterim.define.

## @evidence contracts/development/design.md#principled-representation

The fixed tuple preserves the order of side, foot dimensions, ankle, leg source, body measures and scale. The leg source supplies a full walking definition or the retained ankle capability.

## @evidence contracts/development/design.md#minimal-and-owned-surface

IAutoMovieHumanFootInterim.DefineArgs is the canonical exchange used by AutoMovieHumanFootInterim.define.
