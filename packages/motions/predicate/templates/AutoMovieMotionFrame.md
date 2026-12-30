# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.on

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`onPart` returns a body frame without sampling it. In the palm case of `AutoMovieMotionFrame.test.ts`, the reference extent is the mapped hand length. Compare the played site in the post frame before and after transfer, within 0.5% of that length, and check the contact event separately. A root-only address must still name the cart with no site. Neither case resizes the rig. Current playback is unverified.

`bodyOf.id` supplies the body even when the caller omits the site. `bodyOf.part` preserves unmapped names. A `Contact.hold` using the mapped palm should therefore move only the mapped site, while a root reference on the same body should follow the whole cart. The contact and cart cases still need a common run across both body representations.

Wraps `internal/statement/onPart.ts` so primitives and templates name a body and optional site without raw rig paths; a body with a `names` map has the site translated, and nothing is computed.

`src/templates/AutoMovieMotionFrame.test.ts` checks plain ids, omitted and named sites and `names` maps, and "frame and moment references compose into a played action that varies under a manner" plays it through `AutoMovieMotionContact.hold` and `rest` under `checkVaried` (both seeds, fresh-session replay and two table rows; `internal/test/staging/checkVaried.ts`, `checkManner.ts:44-54`).

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The varied contact plays `leftPalm` through the body's `names` map to `top`. Both sides of the switch to rest have zero velocity. This case previously passed. The separate rotating cart case failed while bringing the marker to its target. The rotating cart case passed in a later run. It checks the marker and rider by their root frames. Motions still needs the full file and its consumers checked together.

`AutoMovieMotionFrame.test.ts` now traces the root references of the cart, rider and marker through both `marks/begin` and `marks/contact`. The earlier run checked the rider alone at the joins. Motions still needs event order and both one-sided rates for all three bodies.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.beside

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Rotation-only offsets in the bow, strike and animal actions previously used the internal frame constructor because the public call required a shift. These consumers now pass an absent shift to `beside`. Their rotations must leave the pivot fixed, including when it moves. Current playback remains unverified.

The cart in `AutoMovieMotionFrame.test.ts` supplies the rotating parent. Compare the marker in that local frame after both offsets have composed, including each supplied `along` displacement. Use 0.5% of the reference arm from the cart pivot for position and 0.5° for orientation. The shift changes no dimensions. The previous cart result does not establish the current varied shift.

`shifted` puts the origin and the supplied rotation or `LEVEL` in `by` and keeps the staging numbers in `shift` on their original axes. A carried mark must rotate the displacement with the cart. The shift cannot be validated by comparing a world-space offset before the turn. The final local displacement and orientation remain unverified on the current source.

Wraps `internal/statement/shifted.ts` to offset any frame reference; `frame`, `shift` and optional `rotation` pass through with no arithmetic.

`AutoMovieMotionFrame.test.ts` checks translational and rotated shapes, and the composed case verifies the shifted target under `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The varied contact previously passed with a 0.4 mm position limit, 0.5% of the moving box's 80 mm side. The second case applies a 0.4 m local Z offset at the cart's quarter turn. In an earlier run, `marks/way/holds` missed by 20 mm. In a later run, the marker reached world X = 0.4 m at 0.8 s and stayed there through 1.2 s. Verification across consumers remains open.

The translating marker and rider are both 80 mm wide. Their earlier 2 mm allowance exceeded 0.5% of that extent. The cart case now limits each final displacement to 0.4 mm and checks the marker against the independent 200 mm midpoint of the 400 mm move as well as the sampled cart position. The tighter comparisons are unverified.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.turned

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The staging rotation accepts a drawn or tabled angle, but the public frame builder restricted that operand to fixed numbers and numeric sums. `turnedBy` and `turned` must retain the full staging operand. A consumer still needs to establish the local-axis order under both a table and a draw.

In the nested cart turns, apply the authored rotations in parent-to-child order when specifying the expected marker pose. Compare the final orientation including twist within 0.5° and the marker position within 0.5% of its radius from the pivot. `turnedBy` passes the sum to the rotation, so a zero sum must also retain the original axes. The current `AutoMovieMotionFrame.test.ts` result is unknown.

`turnedBy` adds one item to `LEVEL.turns`. A sum remains the operand of that turn, so two turns supplied to nested `beside` calls have distinct axes and retain their nesting order. The cart consumer needs the full orientation, including twist, on both sides of the contact. A forward vector alone cannot distinguish the order.

Wraps `internal/statement/turnedBy.ts` for oriented frames; `axis` and `degrees` pass through with no arithmetic.

`AutoMovieMotionFrame.test.ts` checks its shape through `beside`, and the composed case verifies that `turned("y", sum(60, 30))` contributes a 90° turn to the faced frame (`AutoMovieMotionFrame.test.ts:91,139-155`).

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The rotating cart case in `AutoMovieMotionFrame.test.ts` composes quarter turns about X and Z after the cart's Y turn. In an earlier run, the marker failed to reach contact. The replay verified the composed half-turn at contact and 0.4 s later, within 0.5°. Motions still needs the full suite and consumer checks.

The rotating cart check now includes the marker and the cart in `assertActJoins`. A correct final orientation alone cannot establish the rates at entry to the turn and at contact. Motions has no result for those added comparisons.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.facing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`Contact.rest` consumes the opposed axes. Check the frame origin on the contact patch to 0.5% of the patch extent and the full relative half-turn to 0.5°. `AutoMovieMotionFrame.test.ts` must also establish the original orientation after two reversals and the actual support interval independently of angular error. No scale is supplied. No current result is available.

`facing` calls `shifted` with the unit quaternion `(0, 0, 1, 0)` and no displacement. At a surface join the local X and Y axes must reverse and Z must stay fixed. Comparing the two normals alone would miss the wrong twist. The remaining check is the final translated contact and all three axes on a moving parent.

Wraps `internal/statement/facing.ts`, a fixed half-turn about `+Z` for opposing surface contacts; the site passes through with no arithmetic.

`AutoMovieMotionFrame.test.ts` checks the quaternion shape, and the composed case compares the full quaternion of the faced and turned frame within 0.5° (`AutoMovieMotionFrame.test.ts:100,139-155`).

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The new cart case expects the final axes to point along negative X, negative Z and negative Y after the two local turns and reversal. In an earlier run, the marker approach failed before the comparison. The marker reached that orientation in the rotating cart test. The remaining proof covers the full suite and other users of the reversal.

The contact-to-rest transition in the varied case now limits position discontinuity to 0.4 mm for the 80 mm box, down from 1 mm. The half-degree quaternion check still includes twist. The tighter handover and moving marker checks have no matching run.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.held

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionFrame.test.ts` must compare the frozen origin to the authored cart path at the capture cue, including after a later turn. Use 0.5% of the declared travel for displacement and 0.5° for the complete held attitude. A cut after capture must leave that observation time unchanged. The current playback and cut remain unverified.

`held` embeds the original frame and instant together. A moving reference nested under `beside` must stop following the source at the specified moment, even if the consumer starts later. The cart cases need a shared run measuring the frozen frame after the source turns and comparing rates at the transition to the hold.

Wraps `internal/statement/held.ts` so a frame is frozen at a declared moment; `frame` and `moment` pass through with no arithmetic, and the reference names the event at which it is frozen.

`AutoMovieMotionFrame.test.ts` checks the held reference shape, and the composed case moves the live pad and verifies that the held reference keeps the start place under `checkVaried`.

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

`AutoMovieMotionFrame.test.ts` freezes the moving cart at 0.4 s. The translation case previously passed. In the quarter-turn case the marker's root attitude jumped by 0.002551310418 and its angular rate by 0.753611 deg/s at 0.4 s. Angular momentum was undecided near 0.221635 s. The relation missed by 20 mm at 0.8 s.

With the same offset and axes, `AutoMovieMotionFrame.test.ts` previously passed the translation and varied contact cases. The rotating cart again exposed the marker's 0.753611°/s jump on approach and 20 mm miss on contact. The Kinematics owner verified the frozen frame and both varied ram cases. With the quaternion approach correction in `layTrack`, the frozen frame passed again. The marker kept the position and orientation fixed at the quarter turn while the rider followed the cart through its half-turn. Motions still needs the complete suite and all consumer checks on one revision.

The earlier comparison used the sampled cart position as the entire reference. The keyed path has zero endpoint velocities, so the frame frozen at 0.4 s must keep Z at 0.2 m after the cart travels to 0.4 m. Motions must verify this fixed distance along with the rotating frame and live rider.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.moment

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`Contact.hold` reads the offset through its release reference. `AutoMovieMotionFrame.test.ts` must establish the exact dependent event order and unchanged source event under a changed offset. Spatial percentages do not apply to seconds. Compare the resulting tip position in the contact frame against 0.5% of the arm span and the held rotation against 0.5°. Current replay is unverified.

`at` preserves a supplied offset, including zero, and omits the field when absent. It does not qualify an author's path with a template label. A changed release offset must move the consuming contact and its dependent rest while leaving the source event in place. The cut must preserve that source clock. These dependencies remain unverified together.

Wraps `internal/statement/at.ts` to share a clock across actions; `id` and optional `offset` pass through with no arithmetic, so phases reference the event that starts them.

`AutoMovieMotionFrame.test.ts` checks the instant shape with and without an offset, and the composed case uses a drawn and tabled `offset` under `checkVaried`.

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The varied case checks the ordered events for contact, end of hold and end of rest, as well as pose and velocity on both sides of the transition. It previously passed. The same file had previously failed when the marker began to move at the 0.4 s offset. The replay passed the checks at `marks/begin` and `marks/contact`. The full suite and consumer checks remain open.

A rider now leaves a cart 0.4 s before `moves/end`. `AutoMovieMotionFrame.test.ts` also passes `moves/missingStop` at the same offset and requires the compiler to identify the missing moment. Neither new check has run.

The same cart case needs both references checked by the public compiler. Replacing the name must change the finding even though the offset and the cart’s duration stay fixed.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.kept

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A single `kept` observation provides all six directions. Naming the same varied instant once per axis could sample six poses. The repeated hold must retain one observation across its axes and phases. A moving frame with a varied observation time still needs playback.

Each axis points to the same `at` through `keptFrom`. In `AutoMovieMotionFrame.test.ts` the independent reference is the initial rider-to-cart transform, including twist. Compare its subsequent displacement within 0.5% of the rider extent and orientation within 0.5° through the turn. No dimension changes. The six directions still need a common playback result with a varied offset.

`keptFrom` gives all three translations and all three turns the same instant reference. The consuming relation retains those coordinates in its other frame. Unlike a `held` world frame, the rider must travel with the turning cart. The outstanding comparison includes relative position, twist and the incoming and outgoing rates at the switch to rest.

Wraps `internal/statement/keptFrom.ts` to bind the six directions to their value at a moment; the moment passes through with no arithmetic.

`AutoMovieMotionFrame.test.ts` checks the `{ type: "kept", at }` keys, and the composed case uses it in `AutoMovieMotionContact.rest` and verifies that the held pose continues.

Earlier CI passed all 6 cases in the cited Motions test file. Those results predate the current test changes.

The rider's translation and the varied switch to a kept rest previously passed. The second cart case checks the rider's X offset rotating to negative Z and then negative X, together with its orientation. In an earlier run, the rotating case passed both rider checks at 0.4 and 0.8 s, including the rider's heading. Motions still needs the full file and its consumers verified together.

The moving cart case in `AutoMovieMotionFrame.test.ts` checks the release of the kept relation, the rider’s pose on both sides and its speed against the cart’s measured speed. The empty stance check now belongs to `internal/statement/UNSTATED.test.ts`. The cut and the one-sided rate checks still need a run.

At the early cut the cart continues. The relation must still be active on the left and absent on the right, independently of whether the rider’s velocity happens to match the cart at that sample.

- satisfied: false
