# src/vehicles/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence contracts/development/common.md#meaningful-documentation

The shell faces +Z at its reference waterline. The fixed figures are metres or kilograms. Each conflicting override has an input path in the construction result.

## @evidence contracts/development/implementation.md#principled-implementation

The stock bands fix a single hull and oar geometry. The shared draw reports all overrides outside these bands before building either station.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass checks the figures. The admitted hull and each of the two matching scull stations are emitted once.

# src/vehicles/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.vehicle

## @evidence contracts/development/common.md#meaningful-documentation

The stock hull uses its drawn beam and length at the reference waterline. Stroke distance and blade recovery clearance are authored in metres. The two seat landmarks are fractions of drive and recovery. The sweep and slips transfer Holt et al.'s measured men's sliding-seat scull angles, limited by the stock oarlock travel. Drive proportion uses Kleshnev's stroke-rate regression over the measured range. [Holt et al. 2020](https://doi.org/10.3389/fspor.2020.589013).

## @evidence contracts/development/implementation.md#principled-implementation

The blade gives three dip targets through the geometry of its rectangular corners. The highest inboard corner reaches level water at working depth. The lowest outboard corner reaches level water at touch and the authored clearance in recovery. Each target uses the positive lift direction and respects the stock hinge stops. The seat timing uses the same catch and extraction as the oars.

## @evidence contracts/development/implementation.md#efficient-algorithms

The vehicle sheet calculates dip angles once from each side's pivots and blade length. The two stations share the angles of their matching side, and the vehicle law evaluates each lift group once per displayed sample.
