import type { IAutoMovieColor, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelValue } from "@automovie/interface";

/** Beam of one head lamp. */
export interface ICarBeam {
  readonly color?: Pick<IAutoMovieColor, "r" | "g" | "b">;
  readonly intensity: number;
  readonly range: number;
  readonly cone: number;
  readonly full: number;
}

/** Looks and light of a road vehicle's lenses (linear RGB). */
export interface ICarLenses {
  readonly head: ICarLenses.Rgb;
  readonly tail: ICarLenses.ILens;
  readonly indicator: ICarLenses.ILens;
  readonly share: { readonly tail: number; readonly brake: number };
  readonly roughness: number;
}
export namespace ICarLenses {
  export type Rgb = Readonly<Pick<IAutoMovieColor, "r" | "g" | "b">>;
  export interface ILens {
    readonly unlit: Rgb;
    readonly lit: Rgb;
  }
}

/** Car catalogue families. */
export type CarKind = "sedan" | "hatchback" | "van" | "pickup";

/** Named read models of each car family. */
export type CarModel =
  | "jazzElegance"
  | "jazzAdvance"
  | "jazzCrosstarAdvance"
  | "jazzAdvanceSport"
  | "civicElegance"
  | "civicSport"
  | "civicAdvance"
  | "corolla"
  | "camry"
  | "transitL1"
  | "transitL2"
  | "ranger4x2"
  | "ranger4x4";

/** Tyre option names offered by catalogue models. */
export type CarTyre = "r16c" | "r17c" | "r17" | "r18";

/** Painted/finished regions of a car. */
export type CarColored =
  | "body"
  | "doors"
  | "glass"
  | "seats"
  | "metal"
  | "trim"
  | "column"
  | "tyres"
  | "engine"
  | "buckleButtons";

/** What a car's body has behind its front seats. */
export type ICarBody = ICarBody.IBoot | ICarBody.IRoom | ICarBody.IBed;
export namespace ICarBody {
  export interface IBase {
    readonly rows: 1 | 2;
  }
  export interface IBoot extends IBase {
    readonly rear: "lid" | "hatch";
  }
  export interface IRoom extends IBase {
    readonly rear: "room";
    readonly slidingDoor: boolean;
  }
  export interface IBed extends IBase {
    readonly rear: "bed";
  }
}

/** Derived traits shared by body construction, laws and mirror pairs. */
export interface ICarTraits {
  readonly rows: 1 | 2;
  readonly rear: "lid" | "hatch" | "room" | "bed";
  readonly parted: boolean;
  readonly sliding: boolean;
  readonly passes: boolean;
}

/** Optional cockpit and cabin control configuration. */
export interface ICarCockpit {
  readonly transmission: "automatic" | "manual";
  readonly start: "key" | "button";
  readonly parkingBrake: "lever" | "button";
}

/** Outside door handle placement and length. */
export interface ICarHandle {
  readonly drop: number;
  readonly aft: number;
  readonly length: number;
}

/** Partial-override-friendly car build parameters, metres unless stated. */
export interface ICarBuild {
  readonly sheet: {
    readonly skin: number;
    readonly liner: number;
    readonly lip: number;
    readonly roof: number;
    readonly bumper: number;
    readonly floor: number;
    readonly pane: number;
    readonly wall: number;
    readonly rear: number;
    readonly partition: number;
    readonly bed: number;
  };
  readonly lamps: {
    readonly margin: number;
    readonly proud: number;
    readonly head: { readonly width: number; readonly height: number };
    readonly front: number;
    readonly rear: { readonly width: number; readonly height: number; readonly below: number; readonly indicator: number };
    readonly beam: ICarBeam;
    readonly lenses: ICarLenses;
  };
  readonly bonnet: { readonly lid: number; readonly inset: number; readonly perch: number };
  readonly engine: { readonly width: number; readonly height: number; readonly gap: number };
  readonly pillar: { readonly radius: number; readonly inset: number; readonly lean: number };
  readonly wiper: {
    readonly pivots: { readonly driver: number; readonly passenger: number };
    readonly foot: number;
    readonly wide: number;
    readonly high: number;
    readonly spindle: number;
    readonly arm: number;
    readonly blade: { readonly radius: number; readonly gap: number; readonly from: number; readonly held: number };
    readonly sweep: number;
  };
  readonly hub: { readonly cap: number; readonly share: number; readonly width: number };
  readonly door: {
    readonly panel: number;
    readonly skin: number;
    readonly glass: number;
    readonly inset: number;
    readonly gap: number;
    readonly rebate: number;
    readonly rod: number;
    readonly pocket: { readonly depth: number; readonly height: number };
  };
  readonly handle: ICarHandle;
  readonly sliding: {
    readonly panel: number;
    readonly seal: { readonly thickness: number; readonly lap: number };
    readonly release: number;
    readonly groove: number;
    readonly arm: { readonly depth: number; readonly height: number; readonly length: number };
  };
  readonly cargoHandle: { readonly mount: number; readonly depth: number; readonly standoff: number };
  readonly opening: { readonly cargoDoors: number; readonly tailgate: number };
  readonly boot: { readonly sedanLid: number; readonly hatchLid: number; readonly inset: number; readonly load: number };
  readonly seat: {
    readonly width: number;
    readonly depth: number;
    readonly cushion: number;
    readonly backHeight: number;
    readonly backDepth: number;
    readonly offset: number;
    readonly gap: number;
    readonly besideWheelhouse: number;
    readonly besideReel: number;
  };
  readonly steering: { readonly rim: number; readonly spoke: number; readonly column: number; readonly length: number };
  readonly horn: {
    readonly hub: number;
    readonly back: number;
    readonly face: number;
    readonly pad: number;
    readonly thickness: number;
    readonly room: number;
  };
  readonly stalk: {
    readonly radius: number;
    readonly behind: number;
    readonly root: number;
    readonly tip: number;
    readonly grip: number;
    readonly swing: number;
  };
  readonly shroud: { readonly width: number; readonly depth: number; readonly far: number; readonly near: number };
  readonly ignition: { readonly radius: number; readonly x: number; readonly z: number; readonly length: number; readonly turn: number };
  readonly pedal: {
    readonly accelerator: { readonly width: number; readonly depth: number };
    readonly foot: { readonly width: number; readonly depth: number };
    readonly thickness: number;
    readonly stem: number;
    readonly guide: number;
    readonly bore: number;
    readonly clear: number;
    readonly held: number;
    readonly past: number;
    readonly stay: number;
  };
  readonly console: { readonly width: number; readonly height: number; readonly length: number; readonly ahead: number };
  readonly gear: { readonly radius: number; readonly height: number; readonly ahead: number; readonly knob: number; readonly knobLength: number };
  readonly parking: {
    readonly radius: number;
    readonly beside: number;
    readonly behind: number;
    readonly rise: number;
    readonly ahead: number;
    readonly sleeve: number;
    readonly sleeveStart: number;
    readonly grip: number;
    readonly button: readonly [number, number, number];
    readonly holds: number;
  };
  readonly mirror: {
    readonly width: number;
    readonly height: number;
    readonly glass: number;
    readonly housing: readonly [number, number, number];
    readonly ahead: number;
    readonly below: number;
    readonly stem: number;
  };
  readonly doorMirror: {
    readonly width: number;
    readonly height: number;
    readonly glass: number;
    readonly housing: readonly [number, number, number];
    readonly outside: number;
    readonly behind: number;
    readonly arm: number;
    readonly root: number;
  };
  readonly latch: {
    readonly thickness: number;
    readonly height: number;
    readonly length: number;
    readonly drop: number;
    readonly ahead: number;
    readonly stemAhead: number;
    readonly stem: number;
    readonly cup: number;
    readonly bore: number;
    readonly foot: number;
    readonly held: number;
    readonly off: number;
    readonly release: number;
  };
  readonly belt: {
    readonly inside: number;
    readonly clear: number;
    readonly aheadPillar: number;
    readonly aheadPartition: number;
    readonly guideHeight: number;
    readonly rest: number;
    readonly reel: readonly [number, number, number];
    readonly guide: readonly [number, number, number];
    readonly lower: readonly [number, number, number];
    readonly buckle: { readonly width: number; readonly depth: number; readonly height: number };
    readonly fit: number;
    readonly button: { readonly x: number; readonly width: number; readonly height: number; readonly depth: number; readonly press: number };
    readonly stalk: number;
    readonly front: { readonly ahead: number; readonly beside: number; readonly below: number };
    readonly rear: { readonly apart: number; readonly ahead: number; readonly above: number; readonly sunk: number };
  };
  readonly density: {
    readonly glass: number;
    readonly cloth: number;
    readonly metal: number;
    readonly tyre: number;
    readonly engine: number;
  };
}

/** Nested partial build override keeping unstated sibling fields intact. */
export type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends readonly unknown[]
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

/** Every free dimension of a car declaration. */
export type CarDimension =
  | "length"
  | "width"
  | "height"
  | "wheelbase"
  | "wheelDiameter"
  | "tyreWidth"
  | "wheelInset"
  | "frontWheelhouse"
  | "rearWheelhouse"
  | "wheelClearance"
  | "floorHeight"
  | "beltHeight"
  | "bonnetDrop"
  | "bumperTop"
  | "windowHeight"
  | "doorAxle"
  | "frontDoor"
  | "rearDoorAxle"
  | "rearDoorCut"
  | "rearWindowTravel"
  | "pillarSeat"
  | "rearSeatPillar"
  | "rowPitch"
  | "footwell"
  | "occupantOffset"
  | "footOffset"
  | "footLength"
  | "steeringAft"
  | "steeringHeight"
  | "latchPull"
  | "hornPress"
  | "buttonPress"
  | "gearSwing"
  | "parkingSwing"
  | "seatHeight"
  | "seatAft"
  | "hipAboveSeat"
  | "pedalPlane"
  | "steeringDiameter"
  | "steeringAngle"
  | "steeringRatio"
  | "lockTurns"
  | "doorSwing"
  | "pedalTravel"
  | "bonnetSwing"
  | "recline"
  | "bumpTravel"
  | "droopTravel"
  | "bootSwing"
  | "sideDoorWidth"
  | "sideDoorHeight"
  | "sideStep"
  | "cargoFloor"
  | "loadLength"
  | "bedLength"
  | "bedWidth"
  | "bedDepth"
  | "bedFloor"
  | "frontOverhang"
  | "mass";

/** Public affordance ids of a car across all body and cockpit variants. */
export type CarAffordance =
  | "leftSteeringGrip"
  | "topSteeringGrip"
  | "rightSteeringGrip"
  | "driverSeatBackTop"
  | "passengerSeatBackTop"
  | "perchEdge"
  | "brakePedal"
  | "brakePedalFace"
  | "clutchPedal"
  | "clutchPedalFace"
  | "accelerator"
  | "acceleratorFace"
  | "hornPad"
  | "hornFace"
  | "ignition"
  | "startButton"
  | "turnSignalStalk"
  | "turnSignalGrip"
  | "gearSelector"
  | "gearKnob"
  | "parkingBrake"
  | "parkingBrakeGrip"
  | "parkingBrakeButton"
  | "parkingBrakeButtonFace"
  | "rearviewMirror"
  | "driverSideMirror"
  | "passengerSideMirror"
  | "driverInteriorDoorLatch"
  | "driverInteriorDoorLatchFace"
  | "passengerInteriorDoorLatch"
  | "passengerInteriorDoorLatchFace"
  | "rearLeftInteriorDoorLatch"
  | "rearLeftInteriorDoorLatchFace"
  | "rearRightInteriorDoorLatch"
  | "rearRightInteriorDoorLatchFace"
  | "driverSeatbeltAnchor"
  | "driverSeatbeltLowerAnchor"
  | "driverSeatbeltTongue"
  | "driverSeatbeltBuckle"
  | "driverSeatbeltRelease"
  | "passengerSeatbeltAnchor"
  | "passengerSeatbeltLowerAnchor"
  | "passengerSeatbeltTongue"
  | "passengerSeatbeltBuckle"
  | "passengerSeatbeltRelease"
  | "rearLeftSeatbeltAnchor"
  | "rearLeftSeatbeltLowerAnchor"
  | "rearLeftSeatbeltTongue"
  | "rearLeftSeatbeltBuckle"
  | "rearLeftSeatbeltRelease"
  | "rearRightSeatbeltAnchor"
  | "rearRightSeatbeltLowerAnchor"
  | "rearRightSeatbeltTongue"
  | "rearRightSeatbeltBuckle"
  | "rearRightSeatbeltRelease"
  | "driverDoor"
  | "passengerDoor"
  | "rearLeftDoor"
  | "rearRightDoor"
  | "driverDoorGrip"
  | "passengerDoorGrip"
  | "rearLeftDoorGrip"
  | "rearRightDoorGrip"
  | "driverAperture"
  | "passengerAperture"
  | "rearLeftAperture"
  | "rearRightAperture"
  | "rearLeftSillEdge"
  | "rearRightSillEdge"
  | "driverWindow"
  | "passengerWindow"
  | "rearLeftWindow"
  | "rearRightWindow"
  | "driverWindowMouth"
  | "passengerWindowMouth"
  | "rearLeftWindowMouth"
  | "rearRightWindowMouth"
  | "driverSeat"
  | "passengerSeat"
  | "rearSeat"
  | "driverSeatBack"
  | "passengerSeatBack"
  | "rearSeatBack"
  | "wheel"
  | "wiper"
  | "passengerWiper"
  | "frontLeftWheel"
  | "frontRightWheel"
  | "frontLeftSuspension"
  | "frontRightSuspension"
  | "rearLeftSuspension"
  | "rearRightSuspension"
  | "frontLeftSpin"
  | "frontRightSpin"
  | "rearLeftSpin"
  | "rearRightSpin"
  | "driverLeftRest"
  | "passengerLeftRest"
  | "passengerRightRest"
  | "bonnet"
  | "bonnetGrip"
  | "boot"
  | "bootGrip"
  | "load"
  | "slidingDoor"
  | "slidingDoorOut"
  | "slidingDoorGrip"
  | "slidingAperture"
  | "cargo"
  | "cargoLeftDoor"
  | "cargoRightDoor"
  | "cargoLeftDoorGrip"
  | "cargoRightDoorGrip"
  | "tailgate"
  | "tailgateGrip"
  | "bed";

export interface ICarClass {
  readonly body: ICarBody;
  readonly sizes: Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>>;
}

export interface ICarModels {
  readonly figures: Readonly<Record<CarKind, Readonly<Partial<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>>;
  readonly ranges: Readonly<Partial<Record<string, Readonly<Partial<Record<CarDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>>>;
  readonly tyres: Readonly<Partial<Record<string, Readonly<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>>;
}

/** Equipment dimensions no car specification supplies. */
export type CarInstalled =
  | "steeringDiameter"
  | "steeringAngle"
  | "pedalPlane"
  | "seatAft"
  | "hipAboveSeat"
  | "pedalTravel"
  | "bonnetSwing"
  | "recline"
  | "bumpTravel"
  | "droopTravel";
