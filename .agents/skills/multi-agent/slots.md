# Slots

Each owner implements, verifies and repairs a whole outcome and takes one slot. Limit concurrent owners to eight unless the user sets another cap.

The supervisor, coordinator, auditor, researchers and single-task agents such as document editors take no slot until they take over an outcome.

## Filling

The coordinator asks the supervisor to start an owner as soon as all four conditions hold.

- A user order covers the outcome.
- The inputs needed to start exist.
- No existing owner holds the outcome or shares its cause, contract or files.
- A slot is free.

Assign work to an existing owner that holds the outcome or shares its cause, contract or files. If that owner is idle, the coordinator asks the supervisor to resume that owner when a slot is free.

Keep only independent ready work active. Never split an outcome, fill a vacancy automatically or start an agent only to fill a slot.

If the user orders another owner when all slots are taken, the supervisor asks the user which order takes precedence.

## Counting

Count owners with unfinished runs or commands by thread ID. Report their names, slots used and cap. List other running agents separately.
