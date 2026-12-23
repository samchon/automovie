import type {
  AutoMovieQuadrupedLink,
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionProp,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieMotionAircraft,
  AutoMovieMotionBird,
  AutoMovieMotionLegged,
  AutoMovieMotionMachine,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionProp,
  AutoMovieMotionQuadruped,
  AutoMovieMotionRail,
  AutoMovieMotionRotorcraft,
  AutoMovieMotionSail,
  AutoMovieMotionSpacecraft,
} from "@automovie/motions";

/** A public entity law with storable arguments and a placed subject. */
export type IPlaygroundEntityLaw = {
  [Name in keyof ILawInputs]: IEntityLaw<Name>;
}[keyof ILawInputs];

type Placed<Input> = Omit<Input, "model" | "entity" | "placement">;

/** The SDK arguments the gallery does not derive from the staged model. */
interface ILawInputs {
  "AutoMovieMotionAircraft.flight": Placed<AutoMovieMotionAircraft.IFlight>;
  "AutoMovieMotionAircraft.along": Placed<AutoMovieMotionAircraft.IAlong>;
  "AutoMovieMotionBird.flight": Placed<AutoMovieMotionBird.IFlight>;
  "AutoMovieMotionBird.bindWings": Placed<AutoMovieMotionBird.IBindWings> & IBirdCourse;
  "AutoMovieMotionBird.walk": Omit<AutoMovieMotionBird.IWalk, "model" | "body" | "reference" | "feet" | "trajectory"> & ITrajectoryInputs;
  "AutoMovieMotionRotorcraft.autorotate": Placed<AutoMovieMotionRotorcraft.IAutorotation>;
  "AutoMovieMotionFish.bodyTailPose": IFishTail;
  "AutoMovieMotionSnake.serpentinePose": ISnakePose;
  "AutoMovieMotionProp.articulate": Placed<IAutoMovieMotionProp.IArticulateProps>;
  "AutoMovieMotionProp.fracture": IPropFracture;
  "AutoMovieMotionProp.vegetationPose": Placed<AutoMovieMotionProp.IVegetationPose<string>>;
  "AutoMovieMotionProp.vegetationSiblingPose": Placed<AutoMovieMotionProp.IVegetationSiblingPose<string>>;
  "AutoMovieMotionProp.roll": IPropMotion<AutoMovieMotionProp.IRoll>;
  "AutoMovieMotionProp.slide": IPropMotion<AutoMovieMotionProp.ISlide>;
  "AutoMovieMotionProp.spinDown": IPropMotion<Omit<AutoMovieMotionProp.ISpinDown, "mass" | "radius" | "thickness">>;
  "AutoMovieMotionProp.flutter": IPropMotion<AutoMovieMotionProp.IFlutter>;
  "AutoMovieMotionProp.flutterInWind": Placed<AutoMovieMotionProp.IWindFlutter>;
  "AutoMovieMotionMachine.stroke": Placed<AutoMovieMotionMachine.IStroke<string>>;
  "AutoMovieMotionRail.tram": ITram;
  "AutoMovieMotionSail.steady": ISailStudy & ISailHold;
  "AutoMovieMotionSail.turn": IAutoMovieMotionCourseSail.ITurn & ISailTurn;
  "AutoMovieMotionSail.plane": Omit<Placed<AutoMovieMotionSail.IPlane>, "mass" | "beam" | "start" | "end"> & ISailPlane;
  "AutoMovieMotionSpacecraft.launch": Placed<AutoMovieMotionSpacecraft.ILaunch>;
  "AutoMovieMotionSpacecraft.land": Placed<AutoMovieMotionSpacecraft.ILanding>;
  "AutoMovieMotionSpacecraft.slew": Placed<AutoMovieMotionSpacecraft.ISlew>;
  "AutoMovieMotionSpacecraft.dock": Placed<AutoMovieMotionSpacecraft.IDock>;
  "AutoMovieMotionSpacecraft.orbit": Placed<AutoMovieMotionSpacecraft.IOrbit>;
  "AutoMovieMotionSpacecraft.orbitFromState": Placed<AutoMovieMotionSpacecraft.IStateOrbit>;
  "AutoMovieMotionVehicle.drift": ISlipStudy;
  "AutoMovieMotionVehicle.skid": Omit<ISlipStudy, "slide"> & ISkidStudy;
  "AutoMovieMotionVehicle.handbrakeTurn": ISlipStudy;
  "AutoMovieMotionInvertebrate.insectWings": IInsectHover;
  "AutoMovieMotionLegged.pose": Omit<AutoMovieMotionLegged.IPose<string, string, AutoMovieQuadrupedLink>, "model" | "table">;
  "AutoMovieMotionQuadruped.sit": Omit<AutoMovieMotionQuadruped.ITransition<string, string, AutoMovieQuadrupedLink>, "model" | "table">;
  "AutoMovieMotionQuadruped.stand": Omit<AutoMovieMotionQuadruped.ITransition<string, string, AutoMovieQuadrupedLink>, "model" | "table">;
  "AutoMovieMotionQuadruped.attend": Omit<AutoMovieMotionQuadruped.IAttend<string, string, AutoMovieQuadrupedLink>, "model" | "table">;
  "AutoMovieMotionQuadruped.shake": Omit<AutoMovieMotionQuadruped.IShake<string, string, AutoMovieQuadrupedLink>, "model" | "table">;
}

interface ISlipStudy {
  trajectory: IAutoMovieMotionTrajectory.ITrajectory;
  slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
}

interface ISailStudy extends Omit<AutoMovieMotionSail.ISail, "model" | "entity" | "placement" | "hull" | "boom" | "start" | "end"> {
  hull: Omit<IAutoMovieMotionCourseSail.IHull, "mass" | "length" | "beam">;
  payload: number;
}

interface IEntityLaw<Name extends keyof ILawInputs> {
  name: Name;
  subject: string;
  params: ILawInputs[Name];
}

interface IBirdCourse {
  course: Omit<IAutoMovieMotionCourseFlight, "type">;
}

interface ITrajectoryInputs {
  trajectory: IAutoMovieMotionTrajectory.ITrajectory;
}

interface IFishTail {
  /**
   * Positive tail amplitude as a fraction of the drawn fish's length.
   *
   * @exclusiveMinimum 0
   */
  tailAmplitude: number;
  /** Tail beats per second. */
  frequency: number;
  /** Film seconds. */
  start: number;
  end: number;
}

interface ISnakePose {
  /** Wavelength as a fraction of the drawn snake's length. */
  wavelength: number;
  /** Wave cycles per second. */
  frequency: number;
  /** Peak winding angle, degrees. */
  winding: number;
  /** Film seconds. */
  start: number;
  end: number;
}

interface IPropFracture {
  geometry: AutoMovieMotionProp.IFractureGeometry;
  release: number;
  floor: number;
  friction: number;
  velocities: readonly Pick<IAutoMovieVector3, "x" | "z">[];
  /** Fractional variation of the authored slide speeds, keyed by the film seed. */
  variation: number;
}

interface IPropMotion<Motion> {
  motion: Motion;
}

interface ITram {
  path: AutoMovieMotionRail.ITrip["path"];
  run: AutoMovieMotionRail.ITrip["run"];
  length: number;
}

interface ISailHold {
  end: number;
}

interface ISailTurn {
  before: ISailStudy;
}

interface ISailPlane {
  payload: number;
  end: number;
}

interface ISkidStudy {
  slide: Omit<ISlipStudy["slide"], "angle">;
}

interface IHoverMode {
  mode: "hover";
}

interface IInsectHover {
  wings: AutoMovieMotionInvertebrate.IWings & IHoverMode;
  end: number;
}
