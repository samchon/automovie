# src/models/vehicles/air/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A high-wing light aircraft stands on three wheels. Two people sit in its cabin between two doors that open. Yokes, pedals and a lever move elevator, ailerons, rudder, nose wheel and flaps through stated couplings, and propeller and wheels turn on their axles. Relations report a door that meets the strut, shut or fully open, and a seat that meets its door, the other seat, the roof or the tailcone. Two things wait in `aircraft-geometry/createAircraft.ts`: no joint holds a door shut, and a relation does not read a door between the ends of its travel. A joint that locks another and a proof over the whole travel close them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The wing's chord is the handbook's area over the span, stated as a law. The airframe's shape is a list of shares that the author must give. The propeller, the wheelbase, the cabin, its controls and the moving surfaces are inputs with a default. The bore of knobs, grips and pedals is still written in `aircraft-geometry/declareAircraftCabin.ts`; a hand's and a foot's own sizes belong there as inputs too.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The aircraft case checks the wing's chord against its area, the hub's height over the ground and the direction of the propeller's axis. A unit test reads length, span, height and mass and turns the propeller twenty times round. A wing without thickness, a door that opens into the strut and a seat through the cabin's back are reported. Cases open a door, sit a head under the roof, pull and turn a yoke, push a pedal, lower the flaps and build a smaller aircraft at an author's own sizes. These tests have not run since the source changed.

- satisfied: false
