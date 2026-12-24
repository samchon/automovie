# src/templates/everyday/tasks/AutoMovieMotionHumanService.ts#AutoMovieMotionHumanService.scanAndBagCheckout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An item is taken by `Grip.on`, brought to its places by `Reach.arm` with the barcode as the effector, given over by `Custody.regrip` and bagged by `Custody.place`. A pistol scanner is taken and put back the same way, and `Hand.driveHeld` squeezes its trigger.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Where the barcode enters and leaves the glass, where the hands meet and where the window looks are the author's frames. The bagging hand is the opposite of the named one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `service-flatbed-scan` asks each of two bottles to pass at least 18 cm over the scanner bed with its barcode down to the glass within 20 degrees, to be in the left hand at its pass and to end within 20 cm of the inside of the tote. `service-handheld-scan` asks for the index finger at the trigger, for a window within 25 cm of the bottle that looks at it within 5 degrees, and for a scanner back within 1 cm of its place.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanService.ts#AutoMovieMotionHumanService.paymentAndReceiptExchange

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A card in the hand is the effector of a `Reach.arm` whose goals are places on the terminal. The code is one `Hand.sequence` with a `Mechanism.drive` for each key, and the hand over the keys another `Reach.arm`. A receipt is taken by `Grip.on` and carried by `Reach.arm`.

Broken: the strip is a loose sheet from the first second, so nothing tears. The place that waits is tagged in the source. Repair: a change of matter that parts one thing into two, which the engine lacks.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gap over the reader, the depth in the slot and the ends of the swipe are the author's metres, declared as offsets from the sites of the terminal. A code of digits names its keys, and a list names the keys of any other terminal.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `service-card-tap` asks for a card 1 to 2 cm from the reader while it is held there. `service-card-chip` asks for a chip that goes in and comes out again, and `service-card-swipe` for a stripe that goes at least 15 cm. `service-pin-entry` asks for the index finger at five different keys in order and for the left palm at least 8 cm over them. `service-tear-receipt` asks for a strip that goes up at least 5 cm and stays in the hand.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanService.ts#AutoMovieMotionHumanService.serveTrayAndTable

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walk is `Base.travel`, the level tray `Custody.prepareCarry` with a `Reach.arm` for its place, and each thing served a `Grip.on` followed by `Custody.place`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two places of the tray are exported presets, shares of the shoulder half-width and the forearm stated for the hand under it, and the author may give another place or a frame. The walk after the tray is raised is a split of the travel's own length that the clock works out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `service-tray-high`, `service-tray-high-right` and `service-tray-low-clear` ask for a walk of at least 1.9 m and for handles within 3 cm of the height of the middle of the tray from the time it is raised, which over the length of a tray stands for its tilt. The first asks for a tray over the shoulder and at least 3 cm outside it, the second for one outside the other shoulder on the other palm, the third for one at least 15 cm under it. A glass goes from the tray to the table in the first two and from the table to the tray in the third.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanService.ts#AutoMovieMotionHumanService.baristaAndBartend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shaker and the pitcher are taken by `Grip.on`, moved by `Reach.arm` and set down by `Custody.place`. A shake and a swirl are its course stages. The other hand goes along with the cap by a second `Grip.on` and then takes it off. The tamper and the filter holder are each held by `Grip.on` while `Mechanism.drive` moves the joint.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stroke, the number of cycles and the seconds of a shake, the circles of a swirl and the angle of a pour are the author's. A swirl is two waves a quarter turn apart, stated as phases and evaluated by the engine.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `service-cocktail-shake` asks for seven cycles in 1.75 to 2.34 seconds, for a tin that goes at least 14 cm from one crest to the next, for the cap off before the pour, and for a mouth 3 to 8 cm over the cup. `service-tamp-and-lock` asks for a tamper that goes up and down at least 4.5 cm and a holder that turns after it. `service-steam-and-pour` asks for a pitcher that is at least 4.5 cm across its circle after half a turn and for the same place over the cup. The tamper is part of the machine, so tamping a holder on a counter is not shown.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
