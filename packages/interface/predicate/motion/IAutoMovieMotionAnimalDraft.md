# src/motion/IAutoMovieMotionAnimalDraft.ts#IAutoMovieMotionAnimalDraft.ICart

## @evidence contracts/development/common.md#meaningful-documentation

The cart names the vehicle entity and tow sheet, and the animal's material hitch ID.

## @evidence contracts/development/design.md#principled-representation

The cart reuses the towed vehicle contract. The composition supplies the leader and motion window from the same legged plan.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Cart dimensions, axle constraints and wheel link roles remain in the vehicle sheet.

# src/motion/IAutoMovieMotionAnimalDraft.ts#IAutoMovieMotionAnimalDraft.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The author provides one animal course with gait and rig data, and one cart with a site on that rig.

## @evidence contracts/development/design.md#principled-representation

Both component inputs are typed by their motion owners. The draft preparation requires the named hitch on the animal's rig.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The author supplies no copied path, start and end or independent approximation of the hitch for the cart.

# src/motion/IAutoMovieMotionAnimalDraft.ts#IAutoMovieMotionAnimalDraft.IPlans

## @evidence contracts/development/common.md#meaningful-documentation

The result carries the animal's footfalls and pose plan together with the cart pose plan on the same film seconds.

## @evidence contracts/development/design.md#principled-representation

The draft operator uses the placed animal span as the tow's span. The consumer can read or edit either plan at its ordinary public entry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result returns the plans their owners produced. It creates no second motion format.

# src/motion/IAutoMovieMotionAnimalDraft.ts#IAutoMovieMotionAnimalDraft.IResult

## @evidence contracts/development/common.md#meaningful-documentation

Success carries both plans in `value`. The `errors` array identifies a rejected animal course, hitch or vehicle constraint. When only the cart cannot be prepared, the failure value preserves the admitted animal motion.

## @evidence contracts/development/design.md#principled-representation

The shared success discriminant distinguishes the coupled pair from an independently prepared animal. A failed animal course leaves the result value null. Component error types and warnings retain their original meanings.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One shared SDK result reports the joint draft operation.
