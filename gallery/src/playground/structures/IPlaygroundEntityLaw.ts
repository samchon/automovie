import type {
  AutoMovieQuadrupedLink,
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionLegged,
  IAutoMovieMotionProp,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieMotionAircraft,
  AutoMovieMotionBird,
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

type Placed<Input> = Omit<Input, "entity" | "placement">;

/** The SDK arguments the gallery does not derive from the staged model. */
interface ILawInputs {
  "AutoMovieMotionAircraft.flight": Placed<AutoMovieMotionAircraft.IFlight<string>>;
  "AutoMovieMotionAircraft.along": Omit<AutoMovieMotionAircraft.IAlong<string>, "entity" | "plan"> & ITrajectoryInputs;
  "AutoMovieMotionBird.flight": Placed<AutoMovieMotionBird.IFlight<string>>;
  "AutoMovieMotionBird.bindWings": Placed<AutoMovieMotionBird.IBindWings<string>> & IBirdCourse;
  "AutoMovieMotionBird.walk": Omit<AutoMovieMotionBird.IWalk<string>, "entity" | "body" | "reference" | "trajectory"> & ITrajectoryInputs;
  "AutoMovieMotionRotorcraft.autorotate": Placed<AutoMovieMotionRotorcraft.IAutorotation<string>>;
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
  "AutoMovieMotionProp.flutterInWind": Placed<AutoMovieMotionProp.IWindFlutter<string>>;
  "AutoMovieMotionMachine.stroke": Placed<AutoMovieMotionMachine.IStroke<string>>;
  "AutoMovieMotionRail.tram": ITram;
  "AutoMovieMotionSail.steady": ISailStudy & ISailHold;
  "AutoMovieMotionSail.turn": IAutoMovieMotionCourseSail.ITurn & ISailTurn;
  "AutoMovieMotionSail.plane": Omit<Placed<AutoMovieMotionSail.IPlane>, "mass" | "beam" | "start" | "end"> & ISailPlane;
  "AutoMovieMotionSpacecraft.launch": Placed<AutoMovieMotionSpacecraft.ILaunch<string>>;
  "AutoMovieMotionSpacecraft.land": Placed<AutoMovieMotionSpacecraft.ILanding<string>>;
  "AutoMovieMotionSpacecraft.slew": Placed<AutoMovieMotionSpacecraft.ISlew<string>>;
  "AutoMovieMotionSpacecraft.dock": Placed<AutoMovieMotionSpacecraft.IDock<string>>;
  "AutoMovieMotionSpacecraft.orbit": Placed<AutoMovieMotionSpacecraft.IOrbit<string>>;
  "AutoMovieMotionSpacecraft.orbitFromState": Placed<AutoMovieMotionSpacecraft.IStateOrbit<string>>;
  "AutoMovieMotionVehicle.drift": ISlipStudy;
  "AutoMovieMotionVehicle.skid": Omit<ISlipStudy, "slide"> & ISkidStudy;
  "AutoMovieMotionVehicle.handbrakeTurn": ISlipStudy;
  "AutoMovieMotionInvertebrate.insectWings": IInsectHover;
  "AutoMovieMotionLegged.pose": Omit<IAutoMovieMotionLegged.IPose<string, string, AutoMovieQuadrupedLink>, "entity" | "table" | "body">;
  "AutoMovieMotionQuadruped.sit": Omit<AutoMovieMotionQuadruped.ITransition<string, string, AutoMovieQuadrupedLink>, "entity" | "table" | "body">;
  "AutoMovieMotionQuadruped.stand": Omit<AutoMovieMotionQuadruped.ITransition<string, string, AutoMovieQuadrupedLink>, "entity" | "table" | "body">;
  "AutoMovieMotionQuadruped.attend": Omit<AutoMovieMotionQuadruped.IAttend<string, string, AutoMovieQuadrupedLink>, "entity" | "table" | "body">;
  "AutoMovieMotionQuadruped.shake": Omit<AutoMovieMotionQuadruped.IShake<string, string, AutoMovieQuadrupedLink>, "entity" | "table" | "body">;
}

interface ISlipStudy {
  trajectory: IAutoMovieMotionTrajectory.ITrajectory;
  slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
}

interface ISailStudy extends Omit<AutoMovieMotionSail.ISail, "entity" | "placement" | "hull" | "boom" | "start" | "end"> {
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
