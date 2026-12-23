# src/models/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four pieces are declared: a field gun that elevates by its screw, recoils and turns its wheels; a naval gun that elevates and rolls back on its trucks; a fixed mortar; and a swivel gun that traverses and tilts. Tubes are solid, with the muzzle marked as a socket, and firing itself belongs to a motion. No charge or ball enters a solid tube; a bored tube in `firearm-geometry/declareFieldGunTube.ts` and its fellows replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Printed ordnance tables give the field gun and both mortars; recoil, truck diameters and the swivel gun's length and mass are the author's. Elevation follows the screw by a declared level relation and each naval truck follows the recoil by one turn for each circumference, so the compiler finds the positions. The naval carriage, the tube's thickness, the trunnions and the shares of mortar and swivel gun are constants of `stage-mechanisms/CANNON_PIECES_SIZES.ts` and `firearm-geometry/FIELD_GUN_SHARES.ts` that no parameter reaches; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Field gun tests compare trunnions, wheels, vent, muzzle, trail and weight with the 1862 manual and follow the screw's head under the base ring degree by degree. Others weigh each mortar with its bed, stand and roll the naval gun's trucks at two carriage sizes, and take naval and swivel guns to their stops and no further. These tests have not run since the source changed.

- satisfied: false
