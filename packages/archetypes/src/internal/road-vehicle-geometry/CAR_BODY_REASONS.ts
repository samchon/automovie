import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/** What each size of a car's body and cabin measures, as its refusal states it. */
export const CAR_BODY_REASONS: Readonly<
  Partial<Record<AutoMovieArchetypeCar.Dimension, string>>
> = {
  tyreWidth: "Read the tyre's section width from its designation.",
  wheelInset: "Measure from the body's side in to the hub cap.",
  frontWheelhouse: "Measure from the body's side in to the front wheelhouse's inner face.",
  rearWheelhouse: "Measure from the body's side in to the rear wheelhouse's inner face.",
  wheelClearance: "Measure from the tread to the wheel arch at full bump.",
  floorHeight: "Measure the cabin floor above the ground.",
  beltHeight: "Measure the side windows' lower edge above the ground.",
  bonnetDrop: "Measure the bonnet's leading edge below the belt line.",
  bumperTop: "Measure the front bumper's upper edge above the ground.",
  windowHeight: "Measure a side window's opening above the belt line.",
  doorAxle: "Measure from the front axle back to the front door's hinge edge.",
  frontDoor: "Measure the front door along its lower edge.",
  rearDoorAxle: "Measure from the rear door's trailing edge back to the rear axle.",
  rearDoorCut: "Measure how far the rear door's edge over the wheel leans from upright.",
  rearWindowTravel: "Measure how far a rear side window goes down.",
  pillarSeat: "Measure the front seating reference point ahead of the middle pillar.",
  rearSeatPillar: "Measure the rear seating reference point ahead of the rear door's trailing edge.",
  rowPitch: "Measure from the rear to the front seating reference point.",
  footwell: "Measure from the front seating reference point to the firewall.",
  occupantOffset: "Measure from the car's centre line to the driver's.",
  footOffset: "Measure from the driver's centre line to the right foot's.",
  footLength: "Measure from the heel to the ball of the foot along the pedal plane.",
  steeringAft: "Measure the steering wheel's centre behind the ball of the foot.",
  steeringHeight: "Measure the steering wheel's centre above the heel.",
  latchPull: "Measure how far an inside door latch is pulled.",
  hornPress: "Measure how far the horn's pad goes in.",
  buttonPress: "Measure how far a start or parking brake button goes in.",
  gearSwing: "Measure how far the gear selector leans to either side of its middle.",
  parkingSwing: "Measure how far the parking brake's lever is raised.",
};
