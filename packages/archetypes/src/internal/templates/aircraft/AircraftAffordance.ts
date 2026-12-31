import type { AircraftSide } from "./AircraftSide";

export type AircraftAffordance =
  | "propeller"
  | `${AircraftSide}${"Door" | "DoorGrip" | "DoorPull" | "SillEdge" | "Seat"}`
  | `${AircraftSide}${"Column" | "Yoke" | "YokeLeftGrip" | "YokeRightGrip"}`
  | `${AircraftSide}${"Pedal" | "SeatLeftPedal" | "SeatRightPedal"}`
  | `${AircraftSide}${"Flap" | "Aileron" | "Wheel"}`
  | "elevator"
  | "rudder"
  | "flapLever"
  | "flapKnob"
  | "throttle"
  | "throttleKnob"
  | "noseSteer"
  | "noseWheel";
