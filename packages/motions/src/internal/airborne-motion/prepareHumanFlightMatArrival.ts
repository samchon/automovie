import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareHumanMaterialContactPosture } from "../material-contact/posture/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactArrival } from "../material-contact/timing/prepareHumanMaterialContactArrival";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { FLIGHT_MAT_AXES } from "./FLIGHT_MAT_AXES";
import { FLIGHT_MAT_LAND_BONES } from "./FLIGHT_MAT_LAND_BONES";
import type { IFlightMatArrival } from "./IFlightMatArrival";
import { flightMatArrivalRefusal } from "./flightMatArrivalRefusal";
import { prepareHumanFlightIncoming } from "./prepareHumanFlightIncoming";

/** Bind the first finite-face arrival to its movable receiving layer. */
export function prepareHumanFlightMatArrival(
  context: IAutoMovieMotionHumanActionContext,
  props: IFlightMatArrival,
): IAutoMovieMotionHumanPreparedPart {
  const { body, offset }: IAutoMovieMotionHumanActionContext = context;
  const { start, through, end, clockEnd, mat, frequency, travel, land }: IFlightMatArrival = props;
  const bound: typeof AutoMovieMotionHumanRefusal.Bound =
    AutoMovieMotionHumanRefusal.Bound;
  bound.within("start", start, 0, clockEnd, "s");
  bound.within("through", through, start, clockEnd, "s", "both");
  bound.within("end", end, through, clockEnd, "s", "minimum");
  bound.above("frequency", frequency, 0, "Hz");
  bound.above("travel", travel, 0, "m");
  if (mat.entity === undefined) throw flightMatArrivalRefusal("mat", mat, "the finite face must be a named mat prop site");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(mat.entity);
  const { prop }: IAutoMovieMotionHumanPropReader = reader;
  if (prop.fixed === true || prop.soft !== undefined || prop.motion !== undefined ||
      prop.mounted !== undefined || prop.held !== undefined || prop.worn !== undefined ||
      reader.restsThrough?.(offset + end) === false)
    throw flightMatArrivalRefusal("mat", mat, "the receiving layer must be a separately movable rigid prop initially at rest");
  const site: ReturnType<ReturnType<typeof prepareHumanMaterialContact>> =
    prepareHumanMaterialContact(reader, mat.site)(offset + start);
  if (site === undefined) throw flightMatArrivalRefusal("mat", mat.site, "the mat site must provide a finite material outline");
  const face: IAutoMovieRigidTransform = site.opening().frame;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    face.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  bound.above("mat normal.y", normal.y, 0, "");
  const approach: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
    context,
  );
  const last: IAutoMovieMotionHumanPosture = prepareHumanFlightIncoming(
    context,
    through,
  ).posture;
  const exterior: ReturnType<typeof prepareHumanMaterialContactPosture> = prepareHumanMaterialContactPosture(
    body,
    site,
  );
  const span: number = through - start;
  const arrival: ReturnType<ReturnType<typeof prepareHumanMaterialContactArrival>> =
    prepareHumanMaterialContactArrival(span)((elapsed) =>
      exterior(elapsed === span ? last : approach(start + elapsed), face),
    );
  if (arrival === undefined) throw flightMatArrivalRefusal("mat", mat.site, "the displayed exterior has no downward arrival on the finite face");
  const { material }: NonNullable<typeof arrival> = arrival;
  const time: number = start + arrival.time;
  if (!FLIGHT_MAT_LAND_BONES[land].includes(material.bone))
    throw flightMatArrivalRefusal("land", material.bone, "a different displayed body part reaches the mat first");
  const incoming: ReturnType<typeof prepareHumanFlightIncoming> = prepareHumanFlightIncoming(
    context,
    time,
  );
  if (incoming.motion === undefined) throw flightMatArrivalRefusal("start", time, "the contact has no incoming motion interval");
  const posture: IAutoMovieMotionHumanPosture = incoming.posture;
  const bone: number = AutoMovieEngineBoneIndex[material.bone];
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    material.bone,
  ]);
  const worldPoint: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.add(
      face.position,
      AutoMovieEngineQuaternion.rotateVector(face.rotation, material.point),
    ),
    normal,
    material.clearance,
  );
  const world: (shape: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform = (shape) => {
    const placed: IAutoMovieResolvedBone = resolve(assemble(shape).pose)[bone]!;
    return { position: placed.worldPosition, rotation: placed.worldRotation };
  };
  const local: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareRelative(world(posture))(
    {
      position: worldPoint,
      rotation: face.rotation,
    },
  ).position;
  // Follow the same bone-local material point at each incoming key. A derivative
  // of the root alone omits the angular and articulated parts of arrival speed.
  const velocity: IAutoMovieVector3 = incoming.motion(
    (shape): IAutoMovieVector3 => {
      const frame: IAutoMovieRigidTransform = world(shape);
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
      );
    },
  );
  const speed: number = -AutoMovieEngineVector3.dot(velocity, normal);
  bound.above("mat arrival speed", speed, 0, "m/s");
  const response: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareSupport> =
    AutoMovieEngineMotionOscillator.prepareSupport({
      frequency,
      speed,
      travel,
      acceleration: AutoMovieEngineGravity.STANDARD * normal.y,
    });
  if (!response.success)
    throw flightMatArrivalRefusal("mat response", response.errors.map(({ cause }) => cause), "the declared mat cannot support this arrival within its material travel");
  if (response.value === null)
    throw new Error("An admitted mat response must provide its compression curve.");
  const { at }: AutoMovieEngineMotionOscillator.ISupportResponse = response.value;

  // Both actors use the same cubic Hermite fit of the oscillator's position
  // and velocity, as the displayed spring-bed command does for its response.
  const duration: number = end - time;
  const count: number = Math.max(
    1,
    Math.ceil(duration * Math.max(120, 16 * frequency)),
  );
  const seconds: number[] = [time];
  const coefficients: number[] = [];
  const propOrigin: IAutoMovieRigidTransform = reader.frame(offset + start);
  let left: AutoMovieEngineMotionOscillator.ISupportSample = at(0);
  for (let i: number = 1; i <= count; i++) {
    const elapsed: number = duration * i / count;
    const right: AutoMovieEngineMotionOscillator.ISupportSample = at(
      elapsed,
    );
    const current: number = i === count ? end : time + elapsed;
    const width: number = current - seconds[i - 1]!;
    const slope: number = (right.depth - left.depth) / width;
    const square: number = (3 * slope - 2 * left.speed - right.speed) / width;
    const cube: number = (left.speed + right.speed - 2 * slope) / (width * width);
    for (const axis of FLIGHT_MAT_AXES) coefficients.push(
      propOrigin.position[axis] - normal[axis] * left.depth,
      -normal[axis] * left.speed, -normal[axis] * square, -normal[axis] * cube,
    );
    seconds.push(current);
    left = right;
  }
  const position: IAutoMovieMotionHumanPreparedCurve = {
    times: seconds,
    width: 3,
    degree: 3,
    coefficients,
  };
  const compressed: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    position,
  );
  const worldOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    posture.root,
    propOrigin.position,
  );
  const part: IAutoMovieMotionHumanContactWindow["part"] = land === "feet"
    ? material.bone.startsWith("left")
      ? "leftFoot"
      : "rightFoot"
    : land;
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name: `flightMatArrival:${time}:${end}`,
        slot: 0,
        start: time,
        end,
        over: true,
        channels: HUMAN_CHANNEL_ORDER,
        driven: HUMAN_CHANNEL_ORDER,
        read: (t: number): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: AutoMovieEngineVector3.add(compressed(t), worldOffset),
        }),
      },
      {
        type: "prop",
        prop: mat.entity,
        start: time,
        end,
        position,
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [{ time, type: "stop", value: propOrigin.rotation }],
        }),
      },
    ],
    contacts: [
      {
        part,
        kind: land === "back" ? "lie" : "bear",
        start: time / clockEnd,
        end: end / clockEnd,
        support: site.support,
        material,
      },
    ],
    events: [{ name: "touchdown", time }],
    ...(land === "back" ? { ends: { kind: "lying" } } : {}),
  });
}
