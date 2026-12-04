import { AutoMovieEngineBoneIndex, AutoMovieEngineFilmTolerance, AutoMovieEngineGravity, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPreparedTrack, IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFindPreparedSegment } from "../../perform/internal/prepareFindPreparedSegment";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareAssembleHumanPosture } from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import type { IFlightLandingFoot } from "./IFlightLandingFoot";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareFlightLandingPart } from "./prepareFlightLandingPart";
import { refuseFlightLanding } from "./refuseFlightLanding";

/** Read the displayed touchdown and place a level landing on its bearing feet. */
export function prepareHumanFlightLanding<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  plane: number = 0,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, feet, target }: IAutoMovieMotionHumanFlight.ILand<Instant> = props;
  const start: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  AutoMovieMotionHumanRefusal.Bound.within("time", start, 0, phases.end, "s");
  AutoMovieMotionHumanRefusal.Bound.within(
    "end",
    end,
    start,
    phases.end,
    "s",
    "minimum",
  );
  if (feet === "left" || feet === "right") {
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const site = target?.[feet];
    if (target?.[other] !== undefined || (site !== undefined && site.type !== "world"))
      throw refuseFlightLanding("target", target, "only the landing sole can have a fixed world target");
    return prepareHumanFlightOneFootSupport(context, {
      type: "landing",
      start,
      end,
      clockEnd: phases.end,
      side: feet,
      height: site?.transform.position.y ?? plane,
      ...(site === undefined ? {} : { target: site.transform }),
      ...(props.depth === undefined ? {} : { depth: props.depth }),
    });
  }
  AutoMovieMotionHumanRefusal.Bound.one("feet", feet, ["both"]);
  const { posture, speed } = touchdown(context, start);
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftFoot", "rightFoot"])(
    prepareAssembleHumanPosture(body)(posture).pose,
  );
  const left: IFlightLandingFoot = foot("left");
  const right: IFlightLandingFoot = foot("right");
  if (Math.abs(left.height - right.height) > AutoMovieEngineFilmTolerance.SITE)
    throw refuseFlightLanding("target", left.height - right.height, "both soles must touch the same level plane");
  return prepareFlightLandingPart(context, {
    start,
    end,
    clockEnd: phases.end,
    posture,
    speed,
    feet: { left, right },
    ...(props.depth === undefined ? {} : { depth: props.depth }),
  });

  function foot(side: AutoMovieHumanSide): IFlightLandingFoot {
    const bone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")();
    const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, offset),
    );
    const site = target?.[side];
    if (site !== undefined && site.type !== "world")
      throw refuseFlightLanding("target", site, `the ${side} sole needs a fixed world target`);
    const frame: IAutoMovieRigidTransform = site === undefined
      ? { position: { ...shown, y: plane }, rotation: bone.worldRotation }
      : site.transform;
    if (!isLevelFlightSupport(frame) || AutoMovieEngineVector3.distance(shown, frame.position) > AutoMovieEngineFilmTolerance.SITE)
      throw refuseFlightLanding("target", frame.position, `the displayed ${side} sole must arrive on a level world target`);
    return {
      ankle: AutoMovieEngineVector3.subtract(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
      ),
      rotation: frame.rotation,
      height: frame.position.y,
    };
  }
}

interface ITouchdown {
  posture: IAutoMovieMotionHumanPosture;
  speed: number;
}

/** Recover a keyed arc's incoming root and vertical tangent at its last key. */
function touchdown(context: IAutoMovieMotionHumanActionContext, time: number): ITouchdown {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] = context.beneath ?? [];
  const beneath: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
    context,
  );
  for (let i: number = parts.length - 1; i >= 0; --i) {
    const part: IAutoMovieMotionHumanPreparedPart = parts[i]!;
    for (let k: number = part.tracks.length - 1; k >= 0; --k) {
      const track: IAutoMovieMotionHumanPreparedTrack = part.tracks[k]!;
      if (track.start >= time || track.end < time) continue;
      if (track.type === "posture" && track.channels.includes("root"))
        throw refuseFlightLanding("time", time, "the incoming posture has no keyed root tangent");
      if (track.type !== "root") continue;
      const { position, rotation } = track;
      const arc: boolean = part.ends === undefined && position.times.length === 2 && position.degree === 3 &&
        position.coefficients[2] === 0 && position.coefficients[3] === 0 &&
        position.coefficients[6] === -AutoMovieEngineGravity.STANDARD / 2 && position.coefficients[7] === 0 &&
        position.coefficients[10] === 0 && position.coefficients[11] === 0;
      if (part.ends?.kind !== "airborne" && !arc)
        throw refuseFlightLanding("base", part.ends?.kind, "the incoming root track must belong to an airborne part");
      const segment: number = prepareFindPreparedSegment(position)(time);
      // At an interior key, the preceding polynomial supplies the incoming rate.
      const incoming: number = position.times[segment] === time && segment > 0
        ? segment - 1
        : segment;
      const elapsed: number = Math.max(
        0,
        Math.min(time, position.times[position.times.length - 1]!) - position.times[incoming]!,
      );
      const first: number = (incoming * 3 + 1) * (position.degree + 1);
      let rate: number = 0;
      for (let degree: number = position.degree; degree > 0; --degree)
        rate = rate * elapsed + degree * position.coefficients[first + degree]!;
      return {
        posture: {
          ...beneath(track.end === time ? Math.max(track.start, time - 2 * Number.EPSILON * Math.abs(time)) : time),
          ...humanPostureHeadingAngles(prepareReadPreparedRotation(rotation)(time)),
          root: prepareReadPreparedVector(position)(time),
        },
        speed: -rate,
      };
    }
  }
  if (context.entry.base.kind === "airborne" && time === context.entry.time - context.offset)
    return { posture: beneath(time), speed: -context.entry.velocity.linear.y };
  throw refuseFlightLanding(
    "base",
    context.entry.base.kind,
    "touchdown needs an airborne entry or an incoming keyed flight",
  );
}
