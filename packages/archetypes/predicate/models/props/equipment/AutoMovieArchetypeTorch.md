# src/models/props/equipment/AutoMovieArchetypeTorch.ts#AutoMovieArchetypeTorch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two Maglite sizes, or as a `specimen` the author, give the flashlight's length, two diameters and mass, and the author its head length, switch and colors. A barrel, a head and a button are declared from them. The button stands out of the barrel by its travel and goes in until it is flush. The switch lies between head and tail, narrower than the barrel, and its travel stops short of the axis. A specimen's head is at least as wide as its barrel. Drawing between the two models and checking the limits are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The barrel is the length less the head, and the radius is half the diameter. Two rows divide the barrel's length so that the whole switch lies between head and tail. A switch whose author gives no diameter is 12 mm wide, an authored size that `switchDiameter` replaces. The lens is a place that faces ahead; no beam is modelled.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The two-cell and the three-cell torch come out at the length, weight and head diameter their maker prints. The button is drawn where it is pressed. Head, switch and travel follow the author, and each is reported when missing, not positive or outside the barrel, a travel past the axis among them. A pocket torch of its author's sizes is measured, and reported without any one of them, with a maker's model or with a head narrower than its barrel. The pocket torch is new and has not run yet.

- satisfied: false
