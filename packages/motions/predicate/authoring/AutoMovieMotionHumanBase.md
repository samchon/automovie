# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

## @evidence contracts/development/common.md#meaningful-documentation

The signature describes the prop reader consumed by `climb`, the opening frame, the world rate and the conditions that cause a refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The reader and velocity certificate share the same copied data. Every film second applies the formula position at film zero plus world velocity times film seconds, with the same rotation. The course requires the named rigid moving bar and the existing material contacts of an already hanging entry. Applying one horizontal displacement to the rig and every world goal preserves distances to the equally translated bar and keeps the established ground clearance. A constant velocity adds no acceleration in the bar's frame. The fitted relative motion receives the displacement after remapping the authored clock, so a delay or tail still follows the bar through those film seconds.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation checks the two vectors and normalizes the fixed rotation once. A frame read performs one scaled addition. The climb fits support once in the bar's opening frame, remaps its authored time and adds the same affine displacement to the pose and world contacts. No frame search, callback comparison or per-frame fit establishes the motion.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse

## @evidence contracts/development/common.md#meaningful-documentation

The command names the fixed bar, the travel datum and axis for both entries, the alternating transfers, the manner's timing and the cases that refuse.

## @evidence contracts/development/implementation.md#principled-implementation

A hooked course admits a rigid level bar that stays stationary through its clock. The opening grip span and destination must fit on it. A hanging entry requires the preceding action to finish naturally and retain its exact material grip and foot stations. The command compares the displayed grip sockets and toes to those stations using the same half-site tolerance as the fixed material fit. The entered head determines the allowed travel direction. The support planner starts from the displayed joints and keeps the opposite hand and both feet during a hand transfer, then moves each foot separately. The command returns its course clock and fitted base for composition, with all four terminal contacts and the hanging base passed through the hooked course. The hands-only route keeps its original mount and alternating grips.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command reads the staged guide and the opening bones at preparation and sets only the stances needed to reach the destination. The native support planner prepares fitted poses, contacts and the stationary intervals on that clock. Sampling reads those prepared tracks. A caller can add authoring parts to the same clock without rebuilding the route.
