# src/physics/AutoMovieEngineWind.ts#AutoMovieEngineWind.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The result supplies the prepared wind field or the diagnosed input errors.

## @evidence contracts/development/implementation.md#principled-implementation

The wind kernel checks authored gusts and shear before admitting a field. A refused field supplies no substitute wind.

## @evidence contracts/development/implementation.md#efficient-algorithms

The preparatory checks and field data are retained once. Scene sampling reads the same prepared field.

# src/physics/AutoMovieEngineWind.ts#AutoMovieEngineWind.sway

## @evidence contracts/development/common.md#meaningful-documentation

The result carries the branch bend or the original failed branch constraint.

## @evidence contracts/development/implementation.md#principled-implementation

The admitted branch solves under the authored wind. Its refusal carries a null bend and the originating parameter and range.

## @evidence contracts/development/implementation.md#efficient-algorithms

The sampled bend still uses the prepared beam and field. Error mapping adds no sampling work.
