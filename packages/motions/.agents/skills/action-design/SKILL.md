---
name: action-design
description: Defines how actions inherit state, share constraints and join in time.
---

# Action design

Describe success in terms an observer can check. An intended miss is a valid outcome. If the requested outcome is infeasible, return a typed refusal.

## Establish the entry

Start from the displayed state at the cut. Carry position, orientation, rates, active supports and held objects. A pause keeps the arrived pose in its support frame. On a moving platform that pose still travels.

Scale reach and clearance from the actual geometry. Derive timing from distance, available rates and the intended rhythm. When requirements conflict, report the limiting constraint and the feasible range you can establish. Distinguish exhausted search from proven impossibility.

## Assign control

Give each constrained quantity one authority over its interval. Compose the carrier first, then local movement, then resolve contacts against the resulting pose.

During a handover, both participants may touch the object. One trajectory governs it throughout. Specify when control passes, which contacts persist and when the first participant can withdraw.

Let incidental movement yield to a required contact. If two required layers disagree, resolve their shared constraint or report the conflict. Averaging the poses can break both contacts.

## Join in time

Keep exact event times through each change of clock. Select the interval in film time before mapping to local time. Scale rates by the signed clock derivative. Preserve coincident events and their order. Rounding to a frame or adding an epsilon can transfer control to the wrong action.

Match a cycle at the corresponding support phase. Redirect an ongoing movement from its current velocity. Decay only residual offsets after preserving the constraints. Projecting angular velocity onto the offset axis loses transverse motion.

## Vary the performance

Separate stable character traits from variation between repetitions. Draw by seed, occurrence and quantity so an unrelated branch cannot change the draw.

Vary only freedoms the action leaves open. Ground physical ranges in measurements and identify artistic choices as such. Recheck the outcome after variation.
