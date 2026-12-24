import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { selectLiftGrip } from "../human-custody/selectLiftGrip";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { MeetingFrames } from "../human-goals/MeetingFrames";
import { prepareHandStage } from "../human-goals/prepareHandStage";
import { prepareReach } from "../human-goals/prepareReach";
import { motionFailure } from "../motion/motionFailure";

export function prepareGripDrive(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
): IAutoMovieResult<IGripDrive, IAutoMovieCompilerFinding, null> {
  const { target, mechanism, effector, time, start, end, driveStart = time, holdEnd = "end", release = holdEnd } = props;
  const { performer, action } = row;
  const { side } = effector;
  const pressing = mechanism.type === "press" &&
    effector.surface === "indexTip";
  if (!pressing && effector.surface !== "grip")
    return motionFailure("motion.grip", "service", effector.surface ?? "palm", "a measured grip socket",
      "This surface requires a separate contact solution.", ["effector", "surface"]);
  const close: number | undefined = row.instants.find(
    (item) => item.name === time,
  )?.filmSecond;
  const open: number | undefined = row.instants.find(
    (item) => item.name === release,
  )?.filmSecond;
  if (close !== undefined && open !== undefined && close < open) {
    // Ordered grip interval.
  } else return motionFailure("motion.grip", "timing", release, "an ordered grip interval",
    "The grip must close before it opens.", ["release"]);
  const stop: number = Math.min(open, row.interval.end);
  if (close < stop && context.custody?.some((item) => item.carrier === performer && item.bone === `${side}Hand` &&
      item.interval.start < stop && item.interval.end > close))
    return motionFailure("motion.grip", "conflict", side, "a free operating hand",
      "The hand already carries a prop during this grip.", ["effector", "side"]);
  if (target.type === "world" && (mechanism.type === "slide" || mechanism.type === "press" ||
      mechanism.type === "turn" || mechanism.type === "swing")) {
    const from = row.instants.find(
      (item) => item.name === driveStart,
    )?.filmSecond;
    const to = row.instants.find((item) => item.name === holdEnd)?.filmSecond;
    if (
      from !== undefined &&
      to !== undefined &&
      close <= from &&
      from < to &&
      to <= open
    ) {
      // Ordered drive stroke within grip.
    } else return motionFailure("motion.grip", "timing", holdEnd, "a positive stroke within the grip",
      "The hand must finish its stroke before release.", ["holdEnd"]);
    if (props.profile || props.speed !== undefined)
      return motionFailure("motion.grip", "service", action, "a scheduled minimum-jerk slide",
        "This slide requires a profile or pace binding.", ["mechanism"]);
    let position = target.transform.position;
    let endRotationDelta = Q.identity();
    if (mechanism.type === "slide" || mechanism.type === "press") {
      if (typeof mechanism.travel !== "number")
        return motionFailure("motion.grip", "affordance", action, "a joint with a travel coordinate",
          "A free frame cannot supply an articulation stop.", ["mechanism", "travel"]);
      if (mechanism.type === "press") {
        if (mechanism.travel > 0) {
          // Positive inward press travel.
        } else return motionFailure("motion.grip", "range", mechanism.travel, "positive travel", "The press must move inward.");
      }
      const axis = mechanism.type === "press"
        ? { x: 0, y: -mechanism.travel, z: 0 }
        : mechanism.along === "normal"
          ? { x: 0, y: mechanism.travel, z: 0 }
          : { x: mechanism.travel, y: 0, z: 0 };
      position = Rigid.preparePoint(target.transform)(axis);
    } else if (mechanism.type === "turn") {
      const turnAxis = Q.rotateVector(target.transform.rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
      endRotationDelta = Q.prepareAxisAngle(turnAxis)(mechanism.angle);
    } else {
      const { angle } = mechanism;
      if (typeof angle === "string")
        return motionFailure("motion.grip", "affordance", action, "a joint with a travel coordinate",
          "A free frame cannot supply an articulation stop.", ["mechanism", "angle"]);
      const hingeAxis = Q.rotateVector(target.transform.rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
      const hingeDir = Q.rotateVector(target.transform.rotation, {
        x: 1,
        y: 0,
        z: 0,
      });
      const ownerAtClose = context.base(performer, { filmSecond: close });
      const shAtClose = ownerAtClose?.bones?.[Index[`${side}UpperArm`]];
      const shWorld = ownerAtClose && shAtClose
        ? Rigid.preparePoint(ownerAtClose.root)(shAtClose.worldPosition)
        : undefined;
      const latchSpan = 0.75;
      const swingAt = (sign: number) => {
        const hingePos = V.addScaled(
          target.transform.position,
          hingeDir,
          sign * latchSpan,
        );
        const turnQ = Q.prepareAxisAngle(hingeAxis)(-sign * angle);
        const endPos = V.add(
          hingePos,
          Q.rotateVector(turnQ, V.subtract(target.transform.position, hingePos)),
        );
        return { endPos, turnQ };
      };
      const posChoice = swingAt(1);
      const negChoice = swingAt(-1);
      const chosen = !shWorld || V.distance(shWorld, posChoice.endPos) <= V.distance(shWorld, negChoice.endPos)
        ? posChoice
        : negChoice;
      position = chosen.endPos;
      endRotationDelta = chosen.turnQ;
    }
    // Detect coordinate overflow in transformed endpoint.
    if (
      Math.abs(position.x) === Infinity ||
      Math.abs(position.y) === Infinity ||
      Math.abs(position.z) === Infinity
    )
      return motionFailure("motion.grip", "range", action, "a representable slide endpoint",
        "The slide exceeds the coordinate range.", ["mechanism", "travel"]);
    // The free mechanism specifies travel, without a keyed handle. Aim
    // the measured wrist-to-contact ray at the middle of the stroke and
    // keep the same hand orientation while translating or turning.
    const setup = prepareHandStage(
      context,
      meetings,
      row,
      side,
      {
        type: "goal",
        start: time,
        goal: { effector, target, align: "frame" },
      },
      close,
      open,
      row.entry,
    );
    if (!setup.success) return setup;
    const material = setup.value.material;
    const owner = context.base(performer, { filmSecond: close });
    const hand = owner?.bones?.[Index[`${side}Hand`]];
    const elbow = owner?.bones?.[Index[`${side}LowerArm`]];
    let rotation = target.transform.rotation;
    const shoulder = owner?.bones?.[Index[`${side}UpperArm`]];
    if (
      owner &&
      hand &&
      elbow &&
      shoulder &&
      material &&
      V.length(material.position)
    ) {
      const middle = V.prepareLerp(target.transform.position, position)(0.5);
      const ray = V.subtract(
        middle,
        Rigid.preparePoint(owner.root)(elbow.worldPosition),
      );
      const rest = Q.multiply(owner.root.rotation, hand.worldRotation);
      if (V.length(ray)) {
        const turn = Rotation.prepareShortestArcFrom(Q.rotateVector(rest, V.normalize(material.position)))(
          V.normalize(ray),
        );
        rotation = Q.multiply(Q.multiply(turn, rest), material.rotation);
      }
    }
    const endRotation = Q.multiply(endRotationDelta, rotation);
    const arm = prepareReach(context, meetings, row, {
      side,
      start,
      back: end,
      stages: [
        {
          type: "goal",
          start: time,
          end: driveStart,
          goal: {
            effector,
            align: "frame",
            target: {
              type: "world",
              transform: { position: target.transform.position, rotation },
            },
          },
        },
        {
          type: "goal",
          start: holdEnd,
          end: release,
          goal: {
            effector,
            align: "frame",
            target: {
              type: "world",
              transform: { position, rotation: endRotation },
            },
          },
        },
      ],
    });
    if (!arm.success) return arm;
    // Only approach and withdrawal are free. Interpolating joint poses
    // between the two driven endpoints would bend the straight stroke.
    return {
      success: true,
      value: {
        arm: {
          ...arm.value,
          freeArm: {
            arrival: close,
            release: open,
            base: (instant) => context.base(performer, instant),
          },
        },
        contacts: [],
      },
    };
  }
  if (
    target.type !== "site" ||
    target.entity === undefined ||
    !context.props.drives?.has(target.entity)
  )
    return motionFailure("motion.grip", "reference", action, "a site on a driven prop",
      "No articulation carries this target.", ["target"]);
  const prop: string = target.entity;
  // A handle rides its link. A joint's own site, in contrast, is its pivot
  // before travel (poseModel.moveSite). Apply its native travel once to
  // locate the moving grip on a knob or slider.
  const drives = context.props.drives;
  const carrier = context.props.carrier;
  const turn = mechanism.type === "turn"
    ? Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })
    : undefined;
  const radius: number | undefined = turn &&
    drives.crankRadius(prop, target.site);
  const armOffset = radius === undefined
    ? undefined
    : { x: radius, y: 0, z: 0 };
  // A supplied rig can put its operating site on the driven link itself.
  // That frame includes travel already, unlike a fixed model pivot. Detect both
  // explicit `rides` and rigged prismatic links whose carrier frame already
  // translates relative to the prop root across the driven stroke.
  const affordance = context.props.participants?.get(prop)?.affordances?.find(
    (site) => site.id === target.site,
  );
  const fromTime = row.instants.find((item) => item.name === driveStart)?.filmSecond ??
    close;
  const toTime = row.instants.find((item) => item.name === holdEnd)?.filmSecond ??
    open;
  const alreadyMoves = affordance?.rides !== target.site && mechanism.type === "slide" && carrier !== undefined && (() => {
    const instA: Reader.IInstant = { filmSecond: fromTime };
    const instB: Reader.IInstant = { filmSecond: Math.min(toTime, row.interval.end), side: toTime === open ? "left" : "right" };
    const rootA = carrier(prop, undefined, instA);
    const rootB = carrier(prop, undefined, instB);
    const siteA = carrier(prop, target.site, instA);
    const siteB = carrier(prop, target.site, instB);
    if (!rootA || !rootB || !siteA || !siteB) return false;
    const travelA = drives.pose(prop, instA, rootA)?.travels[target.site];
    const travelB = drives.pose(prop, instB, rootB)?.travels[target.site];
    if (
      travelA === undefined || travelB === undefined || Math.abs(travelB - travelA) <= 1e-4
    )
      return false;
    const localA = Rigid.prepareRelative(rootA)(siteA).position;
    const localB = Rigid.prepareRelative(rootB)(siteB).position;
    return V.distance(localA, localB) > 1e-4;
  })();
  const riding = affordance?.rides === target.site || alreadyMoves;
  let wrap: Frame | undefined;
  let wrapSlide: {
    readonly from: number;
    readonly to: number;
    readonly slerp: (u: number) => Frame["rotation"];
  } | undefined;
  if ((mechanism.type === "swing" &&
    !pressing &&
    affordance?.kind === "handle") ||
      (mechanism.type === "slide" &&
        !pressing &&
        (affordance?.kind === "handle" ||
        affordance?.kind === "slider"))) {
    const rig = context.rigs.get(performer);
    const grip = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const owner = context.base(performer, { filmSecond: close });
    if (rig?.human && grip && owner && carrier) {
      const from = fromTime;
      const to = toTime;
      // Check both holds and the speed and acceleration extrema of the stroke.
      const peak = Math.sqrt(3) / 6;
      const times = new Set([
        close,
        from,
        ...[0.5 - peak, 0.5, 0.5 + peak].map((u) => from + (to - from) * u),
        to,
        open,
      ]);
      const keys = [];
      for (const sampleTime of times) {
        if (sampleTime > row.interval.end) break;
        const instant: Reader.IInstant = {
          filmSecond: sampleTime,
          side: sampleTime === open ? "left" : "right",
        };
        const pivot = carrier(prop, target.site, instant);
        if (!pivot) return motionFailure("motion.grip", "reference", target.site,
          "the driven handle throughout travel", "A hinge frame is missing.", ["target"]);
        let pose: Frame = pivot;
        if (mechanism.type === "slide" && !riding) {
          const root = carrier(prop, undefined, instant);
          const travel = root &&
            drives.pose(prop, instant, root)?.travels[target.site];
          if (travel === undefined) return motionFailure("motion.grip", "reference", target.site,
            "the driven slider travel", "A slider travel is missing.", ["target"]);
          pose =
            { position: Rigid.preparePoint(pivot)({ x: travel, y: 0, z: 0 }), rotation: pivot.rotation };
        }
        keys.push({ time: sampleTime, pose });
      }
      const identity = {
        position: { x: 0, y: 0, z: 0 },
        rotation: Q.identity(),
      };
      const isHandle = affordance.kind === "handle";
      const diameter = isHandle && affordance.symmetry === "round"
        ? affordance.aperture
        : undefined;
      const opposed = isHandle && affordance.symmetry === "none";
      const selected = selectLiftGrip(
        { row, base: context.base },
        rig,
        side,
        owner,
        grip.frame,
        identity,
        keys,
        !isHandle,
        diameter,
        opposed,
      );
      if (selected.status === "missingEvidence")
        return motionFailure("motion.grip", "reference", selected.target, "complete articulated bones for handle swing",
          selected.reason, ["target"]);
      if (selected.status === "admitted") wrap = selected.handle;
      else if (!isHandle && keys.length >= 2) {
        // A 1D slider/string (e.g. a bowstring drawn from brace height to
        // cheek anchor) has no rigid 3D handle locking wrist roll across the
        // full excursion. Solve endpoint wrist wraps and SLERP smoothly on
        // the stroke while keeping zero position offset on the slider site.
        const endKey = keys[keys.length - 1]!;
        const endOwner = context.base(performer, { filmSecond: endKey.time, side: endKey.time === open ? "left" : "right" }) ??
          owner;
        const startSel = selectLiftGrip(
          { row, base: context.base },
          rig,
          side,
          owner,
          grip.frame,
          identity,
          [keys[0]!],
          true,
        );
        const endSel = selectLiftGrip(
          { row, base: context.base },
          rig,
          side,
          endOwner,
          grip.frame,
          identity,
          [endKey],
          true,
        );
        if (startSel.status === "admitted" && endSel.status === "admitted") {
          wrapSlide = {
            from,
            to,
            slerp: Q.prepareSlerp(startSel.handle.rotation, endSel.handle.rotation),
          };
        }
      }
    }
  }
  const { share: slideShare } = Sampling.prepareMinimumJerk();
  const applyWrap = (frame: Frame, instant: Reader.IInstant): Frame => {
    if (wrap) return Rigid.prepareCompose(frame)(wrap);
    if (!wrapSlide) return frame;
    const span = wrapSlide.to - wrapSlide.from;
    const raw = span > 0
      ? Math.max(0, Math.min(1, (instant.filmSecond - wrapSlide.from) / span))
      : 1;
    return Rigid.prepareCompose(frame)({
      position: { x: 0, y: 0, z: 0 },
      rotation: wrapSlide.slerp(slideShare(raw)),
    });
  };
  const moving: IGoalContext = !wrap && !wrapSlide && (mechanism.type === "swing" || riding) ? context : {
    ...context, props: { ...context.props, carrier(
      id,
      site,
      instant,
      selected,
    ) {
      const pivot = carrier?.(id, site, instant, selected);
      if (!pivot || id !== prop || site !== target.site) return pivot;
      if (mechanism.type === "swing" || riding)
        return applyWrap(pivot, instant);
      const root = carrier?.(id, undefined, instant, selected);
      const travel = root && drives.pose(id, instant, root)?.travels[target.site];
      if (travel === undefined) return undefined;
      // A crank's free handle orbits the axle while the grip keeps its facing.
      if (turn && armOffset) return {
        position: Rigid.preparePoint(pivot)(Q.rotateVector(turn(travel), armOffset)), rotation: pivot.rotation,
      };
      if (mechanism.type === "press")
        return { position: Rigid.preparePoint(pivot)({ x: 0, y: -travel, z: 0 }), rotation: pivot.rotation };
      const driven = turn ? { position: pivot.position, rotation: Q.multiply(pivot.rotation, turn(travel)) }
        : { position: Rigid.preparePoint(pivot)({ x: travel, y: 0, z: 0 }), rotation: pivot.rotation };
      return applyWrap(driven, instant);
    } },
  };
  const arm = prepareReach(moving, meetings, row, {
    side,
    start,
    back: end,
    ...(pressing ? { shape: "point" as const } : {}),
    stages: [
      {
        type: "goal",
        start: time,
        end: release,
        touch: true,
        goal: {
          effector,
          target,
          align: pressing ? "contact" : "frame",
          track: "live",
        },
      },
    ],
  });
  if (!arm.success) return arm;
  return {
    success: true,
    value: {
      arm: arm.value,
      contacts: close < stop
        ? [
            {
              performer,
              action,
              start: close,
              end: stop,
              counterpart: prop,
              ...(pressing ? { kind: "bear" as const, load: 0 } : { kind: "grip" as const }),
              part: `${side}Hand`,
              support: {
                kind: "prop",
                subject: prop,
                point: target.site,
                carries: false,
              },
            },
          ]
        : [],
    },
  };
}

interface IGripDrive {
  arm: IGoalTrack;
  contacts: readonly Reader.IContact[];
}
