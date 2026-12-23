# src/models/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two Maglite sizes give the flashlight's length, two diameters and mass, the author its head length and switch, and a barrel, a head and a button are declared from them. The button stands out of the barrel by its travel and goes in until it is flush. The switch lies between head and tail, narrower than the barrel, and its travel stops short of the axis. Drawing between the two models and checking the limits are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The barrel is the length less the head, and the radius is half the diameter. A switch whose author gives no diameter is 12 mm wide, an authored size. The lens is a place that faces ahead; no beam is modelled.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The two-cell and the three-cell torch come out at the length, weight and head diameter their maker prints. The button is drawn where it is pressed. Head, switch and travel follow the author, and each is refused when missing, not positive or outside the barrel, a travel past the axis among them. These tests are written and not run.

- satisfied: false
