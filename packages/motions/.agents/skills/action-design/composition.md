# Combine movements

## Layer movements

Let one operation control each constrained quantity over its interval. Let a required contact override incidental movement.

Put requirements that must hold together in one operation, so the compiler solves them together or reports the conflict. Two operations blended over the same joints can break both contacts.

Declare a pause on a moving platform as a hold in the platform's frame.

## Hold a prop

Declare the grip, the interval it holds and the prop's path. Never declare a separate path for the hand.

## Coordinate participants

Declare one meeting that names every role, its contacts and its instants. Mark a role that cannot move as fixed. When one participant's motion is already known, refer to it instead of declaring a meeting.

During a handover both participants may touch the prop. Declare one trajectory for the prop throughout. Specify when control passes, which contacts persist and when the first participant can withdraw.

## Share and cut a clock

Declare each shared instant once, on the clock that owns it. Refer to it by name everywhere else.

Never make a required event depend on a seeded draw or on the displayed level of detail.

At each cut, declare the contacts and held props that continue into the next action.

## Change garment supports

Name the same material points from hanger to grip to wearer. Declare the events that open and close each unsupported interval.

Declare each fastener change with its grip and brace contacts. On removal, require the next support before releasing the last one unless the item should fall.
