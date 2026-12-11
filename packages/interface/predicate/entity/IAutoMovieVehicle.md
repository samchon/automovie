# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars

## @evidence contracts/development/common.md#meaningful-documentation

The stroke is measured in path metres and oar travels in degrees. The drive and recovery share one distance clock. A missing slide leaves a pinned or fixed-seat boat with no seat travels.

## @evidence contracts/development/design.md#principled-representation

Drive, lift and feathering apply to different authored rig links. The optional slide adds only the rail links and the two timing landmarks needed for the leg stroke. The vehicle law verifies the slide's timing and independent prismatic joint ranges before sampling.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The hull law reads the existing stroke phase for both oars and seats. The rig owns each rail's travel in metres, so an oar sheet cannot supply a competing length.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOarLift

## @evidence contracts/development/common.md#meaningful-documentation

Each value is actual dip joint travel in degrees. The blade is at working depth in the middle of the drive, touches at catch and extraction, and rises to the clearance value during recovery.

## @evidence contracts/development/design.md#principled-representation

An oar sheet selects either common lifts from a rig already set at working depth or groups of absolute joint angles. The shell producer derives the absolute values from the two oarlock heights and the stock blade geometry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One geometry group drives all its links from one phase reading. The old fixed-seat contract still supplies shared angles directly.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRowingSlide

## @evidence contracts/development/common.md#meaningful-documentation

At the catch every seat is at joint zero. Each reaches its own link's positive stop at `driveEnd`, holds there until `recoveryStart`, then returns to zero before the next catch. Both fields are fractions of their respective phase. British Rowing describes the legs opening ahead of the arm draw and hands moving away before the slide returns. The scene authors choose the timing fractions for their stroke. [British Rowing on-water technique](https://www.britishrowing.org/knowledge/rower-development/british-rowing-technique/water-rowing-technique/).

## @evidence contracts/development/design.md#principled-representation

The drive law rejects an out-of-phase landmark and a duplicate, coupled, interlocked or non-prismatic seat. An admitted rail's range contains zero and has a finite positive end. The minimum-jerk profile holds both stops with zero boundary velocity and acceleration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One phase pair synchronizes any number of seats. Each uses the named link's own declared positive limit. The same stroke clock still emits catch and extraction for the attached rowers.
