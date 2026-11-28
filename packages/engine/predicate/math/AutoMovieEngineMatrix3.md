# src/math/AutoMovieEngineMatrix3.ts#AutoMovieEngineMatrix3.skew

## @evidence contracts/development/common.md#meaningful-documentation

Names the cross-product order, output layout and finite coordinate check.

## @evidence contracts/development/implementation.md#principled-implementation

Writing the signed entries of the antisymmetric matrix makes its product with a column vector equal the right-handed cross product. Check all three slots by index so missing or nonfinite coordinates are refused before constructing the result.

## @evidence contracts/development/implementation.md#efficient-algorithms

One fixed-size admission scan precedes the output literal. It writes the signed entries and three diagonal zeros directly.

# src/math/AutoMovieEngineMatrix3.ts#AutoMovieEngineMatrix3.multiply

## @evidence contracts/development/common.md#meaningful-documentation

Names the matrix order, finite input checks, ownership and intermediate overflow policy.

## @evidence contracts/development/implementation.md#principled-implementation

Each result entry is one left row dotted with one right column. Check both operands for finite entries before arithmetic. A signed infinity after a finite product or addition is an intermediate overflow, and it throws.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each input is checked once. Fixed loops perform 27 products and their additions, with one nine-element output and no per-row allocation.

# src/math/AutoMovieEngineMatrix3.ts#AutoMovieEngineMatrix3.transpose

## @evidence contracts/development/common.md#meaningful-documentation

Names the transposition, row-major format, finite entry checks and fresh result.

## @evidence contracts/development/implementation.md#principled-implementation

Each output row copies the corresponding input column. The indexed admission check rejects missing or nonfinite entries, and exact copies preserve values such as signed zero.

## @evidence contracts/development/implementation.md#efficient-algorithms

One fixed-size check precedes the literal, which copies nine indices into a new array without arithmetic.

# src/math/AutoMovieEngineMatrix3.ts#AutoMovieEngineMatrix3.apply

## @evidence contracts/development/common.md#meaningful-documentation

Names the checked matrix and vector shape, finite entries, result tuple and intermediate overflow policy.

## @evidence contracts/development/implementation.md#principled-implementation

Each coordinate is the dot product of an input row with the column vector. Check both lengths and each resident number before computing. Signed infinity from a product or partial sum is a separate representability error.

## @evidence contracts/development/implementation.md#efficient-algorithms

Fixed admission and arithmetic loops check both operands and accumulate nine products. The operation allocates just its result tuple.
