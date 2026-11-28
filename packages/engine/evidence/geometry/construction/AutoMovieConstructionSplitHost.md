# src/geometry/construction/AutoMovieConstructionSplitHost.ts#AutoMovieConstructionSplitHost.IBoundary

## @evidence contracts/development/common.md#meaningful-documentation

Describes the local strip chart with a zero cut station, the retained host's outward normal, the station direction into the split and the original host station in millimetres.

## @evidence contracts/development/design.md#principled-representation

The strip and station reader are made from the same transverse cut by create. The unit normal is the opposite of the plane's kept-side normal. The signed direction identifies which original station interval the host retains.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Split realization reads the strip and normal to build the bands. The cycle readers need only the native station and the retained side. All use the same prepared cut.

# src/geometry/construction/AutoMovieConstructionSplitHost.ts#AutoMovieConstructionSplitHost.IBoundary.at

## @evidence contracts/development/common.md#meaningful-documentation

Reads the cut station in millimetres at the original host phase in radians. A root outside the admitted bracket or retained face fails admission.

## @evidence contracts/development/implementation.md#principled-implementation

SkinCut finds the transverse plane crossing. The wrapper requires a finite interior root on the retained original chart before exposing its station.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reader reuses the prepared cut and copies of the existing cycle boundaries. It solves and checks one phase per call and retains no query result.

# src/geometry/construction/AutoMovieConstructionSplitHost.ts#AutoMovieConstructionSplitHost.create

## @evidence contracts/development/common.md#meaningful-documentation

Prepares a declared plane cut against the original face in millimetres. Returns the cut or a refusal, and rejects inadmissible roots when accessed.

## @evidence contracts/development/implementation.md#principled-implementation

The declared plane is carried to the tree and oriented toward the kept side. Regular chain layers bracket a transverse plane crossing. The wrapper requires each queried root to lie in the regular station interval and on the retained original face. The strip uses the chain rule for the change from its local station to the original host station plus the phase-dependent cut.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation filters the layers, copies the existing cycles and admits the requested column phases once. Each later read solves a single cut phase, checks the retained face and evaluates the original surface only when the strip jet is requested. The returned boundary owns its preparation for the realization.

# src/geometry/construction/AutoMovieConstructionSplitHost.ts#AutoMovieConstructionSplitHost.parentCycle

## @evidence contracts/development/common.md#meaningful-documentation

Keeps hit tests and crossings on the native host phase and exposes the cut itself as the station boundary in millimetres.

## @evidence contracts/development/implementation.md#principled-implementation

The retained side is the station side opposite the signed exit direction. A periodic phase identifies its ordered arc segment, and that segment's directed share maps to the assigned neighbour phase at strip station zero.

## @evidence contracts/development/implementation.md#efficient-algorithms

Copies the cycle's phase coordinates once. A foot query searches the phases in logarithmic time and evaluates the cut at the queried phase. The crossing reuses the foot when supplied. The returned cycle owns the phase coordinates.

# src/geometry/construction/AutoMovieConstructionSplitHost.ts#AutoMovieConstructionSplitHost.bandCycle

## @evidence contracts/development/common.md#meaningful-documentation

Returns a cycle that crosses into the parent at the exact original host cut station, or into another band at its start.

## @evidence contracts/development/implementation.md#principled-implementation

The directed share of the band's piecewise boundary identifies the corresponding phase of the adjoining face. A crossing to the original host reads the cut at that phase. A crossing between bands uses their common zero station.

## @evidence contracts/development/implementation.md#efficient-algorithms

The cycle reuses the existing arc neighbours and the prepared cut. A crossing with an existing foot needs only the neighbour mapping and, for the host, one cut read. Otherwise it first locates the foot on the original cycle.
