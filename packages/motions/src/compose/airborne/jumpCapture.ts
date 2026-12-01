import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";
import { jumpLanding } from "./jumpLanding";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareJumpFlightSolve } from "./jumpFlight";
import type { IJumpFlightFlight } from "./jumpFlight";
import type { IJumpLandingLanding } from "./jumpLanding";
import type { IJumpEndpointsEnds } from "./jumpEndpoints";
import type { IJumpStateState } from "./jumpState";

/*
 * A jump's ballistics and the landing's capture (`jump.plan`): the centre of
 * mass at the achieved take-off and touchdown poses, the flight between them,
 * the touchdown root moved behind the footprints so the extrapolated centre of
 * mass lies over the feet as they land, and the flight solved again to that
 * caught landing. Read from the plan's body, mass model, parameters, heights,
 * landing and endpoint states.
 * Parameter scope: What the plan solves the flight from.
 * Returns: The take-off centre, the caught landing, its endpoints and centre,
 * and the flight to it.
 * When the apex is not positive or does not clear a
 * raised landing (`jumpFlight`).
 */
export function jumpCapture(scope: IJumpCaptureScope): IJumpCaptureCapture {
  const {
    body,
    model,
    context,
    l,
    rise,
    to,
    landingHeading,
    upright,
    headingChange,
    endpoints,
    startState,
    endState,
  }: IJumpCaptureScope = scope;
  // Ballistics and free goals inherit these same achieved endpoint poses.
  const readMassBones: IHumanPoseBones = preparePoseBones(
    body,
    model.segments.map(
      (segment): AutoMovieHumanoidBone => segment.bone,
    ),
  );
  const comT: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      readMassBones(startState.pose),
    );
  const comL: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      readMassBones(endState.pose),
    );
  const solve: (comL: IAutoMovieVector3) => IJumpFlightFlight =
    prepareJumpFlightSolve(comT, context.params.apex, l, rise);
  const flight: IJumpFlightFlight = solve(comL);
  // The landing's capture (Hof 2008, Hum Mov Sci 27:112; Pratt et al. 2006,
  // the capture point): the root touches down behind the footprints by the
  // flight's horizontal speed over the body's pendulum frequency, the one
  // the balance audit reads (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`), so
  // the extrapolated centre of mass, the centre plus its speed over that
  // frequency, lies over the feet as they land: the place a body can stop
  // over. The speed is the flight's own, the distance its centre covers
  // over its time; the offset shortens that distance, so with `D` the
  // distance to a landing over the feet and `T` the flight's time (set by
  // the heights alone) the speed is `D / (T + 1 / omega)` in closed form.
  const omega: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(l),
    );
  const ahead: number = Math.max(
    0,
    (comL.x - comT.x) * Math.sin((landingHeading * Math.PI) / 180) +
      (comL.z - comT.z) * Math.cos((landingHeading * Math.PI) / 180),
  );
  const caught: IJumpLandingLanding = jumpLanding(
    body,
    to,
    landingHeading,
    rise,
    upright.lean,
    headingChange !== 0,
    ahead / (flight.T + 1 / omega) / omega,
  );
  const caughtEnds: IJumpEndpointsEnds = endpoints(caught.touched);
  const caughtCentre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      readMassBones(caughtEnds.end.pose),
    );
  const { vy, T, launch, land }: IJumpFlightFlight = solve(caughtCentre);

  return { comT, caught, caughtEnds, caughtCentre, vy, T, launch, land };
}

/*
 * What a jump's capture reads and what it gives.
 */

/*
 * What a jump plan solves its flight from.
 */
export interface IJumpCaptureScope {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The body's mass model.
   */
  model: IAutoMovieResolveCenterOfMass.IModel;

  /*
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>;

  /*
   * The hip height, metres.
   */
  l: number;

  /*
   * The landing surface's height, metres.
   */
  rise: number;

  /*
   * The destination on the floor.
   */
  to: IAutoMovieVector3;

  /*
   * The landing's heading, degrees.
   */
  landingHeading: number;

  /*
   * The upright stand's alignment.
   */
  upright: IAutoMovieMotionHumanStandUpright.IAlignment;

  /*
   * The turn from the take-off heading to the landing's, degrees.
   */
  headingChange: number;

  /*
   * The endpoints' reader, at the unlowered touchdown root.
   */
  endpoints: (rootL: IAutoMovieVector3) => IJumpEndpointsEnds;

  /*
   * The achieved take-off state.
   */
  startState: IJumpStateState;

  /*
   * The achieved touchdown state.
   */
  endState: IJumpStateState;
}

/*
 * The flight to the caught landing.
 */
export interface IJumpCaptureCapture {
  /*
   * The centre of mass at take-off.
   */
  comT: IAutoMovieVector3;

  /*
   * The caught landing.
   */
  caught: IJumpLandingLanding;

  /*
   * The endpoints to the caught landing.
   */
  caughtEnds: IJumpEndpointsEnds;

  /*
   * The centre of mass at the caught touchdown.
   */
  caughtCentre: IAutoMovieVector3;

  /*
   * The vertical take-off speed, metres a second.
   */
  vy: IJumpFlightFlight["vy"];

  /*
   * The flight's time, seconds.
   */
  T: IJumpFlightFlight["T"];

  /*
   * The centre's launch velocity.
   */
  launch: IJumpFlightFlight["launch"];

  /*
   * The centre's landing velocity.
   */
  land: IJumpFlightFlight["land"];
}

