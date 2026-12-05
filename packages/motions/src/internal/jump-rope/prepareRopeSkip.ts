import type {
  IAutoMovieMotionHumanRopeSkipPresentation,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionEvent,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineGravity,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { HumanFootOutline } from "../foot-support/HumanFootOutline";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/**
 * Drive a visible rope on the clock of a placed two-foot skip.
 *
 * The central cable runs transversely and revolves over the neutral body height
 * and below the foot station. The two side legs complete a four-point cable of
 * the specified length. Its orbit starts overhead and reaches the bottom at the
 * action's airborne underpass. If needed, the rope waits at the overhead
 * position so its entire passage fits within the flight. Each handle follows
 * the displayed grasp's wrapped axis, with its local +Z end on the thumb side.
 * The cable can flex where it joins that end. A film host poses its two barrels
 * and supplies the unindexed cord to the existing soft-prop draw binding. This
 * is a derived staging curve.
 * Returns: A seekable film-time sampler, undefined outside the surviving
 * action.
 * For invalid dimensions, an incompatible action, or a
 * rope that cannot span the sampled pose above the floor.
 */
export function prepareRopeSkip(
  input: IAutoMovieMotionHumanRopeSkipPresentation,
): (t: number) => IAutoMovieMotionHumanRopeSkipPresentation.IFrame | undefined {
  const {
    performance,
    performer,
    action,
    subject,
    length,
    radius,
    handleLength,
    handleDiameter = DEFAULT_HANDLE_DIAMETER,
  } = input;
  if (
    ![length, radius, handleLength, handleDiameter].every(
      (metres: number): boolean => metres > 0,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rope",
      value: { subject, length, radius, handleLength, handleDiameter },
      reason: "a skipping rope needs positive dimensions",
      fix: "supply the measured cord and handle dimensions in metres",
    });

  const segments: readonly IAutoMovieMotionHumanSegment[] =
    performance.segments(performer);
  const matches: IAutoMovieMotionHumanSegment[] = segments.filter(
    (part: IAutoMovieMotionHumanSegment): boolean =>
      part.id === action && part.name === "ropeSkip",
  );
  const anchored: IAutoMovieMotionHumanSegment | undefined =
    matches.length === 1 ? matches[0] : undefined;
  function timeOf(name: string): number | undefined {
    return anchored?.motion.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === name,
    )?.time;
  }
  const lift: number | undefined = timeOf("takeoff");
  const pass: number | undefined = timeOf("ropeUnder");
  const land: number | undefined = timeOf("landed");
  if (
    anchored === undefined ||
    lift === undefined ||
    pass === undefined ||
    land === undefined ||
    lift < 0 ||
    lift >= pass ||
    pass >= land ||
    land > anchored.motion.end
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "action",
      value: action,
      reason: "the rope needs one anchored skip with an airborne underpass",
      fix: "place and anchor a ropeSkip action for this performer",
    });
  // Bound after narrowing: the hoisted `sample` below reads it.
  const segment: IAutoMovieMotionHumanSegment = anchored;

  const { body, entry } = segment.context;
  const yaw: number = entry.posture.yaw;
  const forward: IAutoMovieVector3 = humanFrameForward(yaw);
  const left: IAutoMovieVector3 = humanFrameForward(yaw + 90);
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const outlines = sides.map((side) => {
    const frames: readonly IAutoMovieHumanoidSurfaces.IFrame[] =
      HumanFootOutline(body, side);
    return { side, frames, sole: prepareSolePoints(frames) };
  });
  const bonesAt: ReturnType<typeof performance.bones> =
    performance.bones(performer);
  const opened: ReturnType<ReturnType<typeof performance.bones>> = bonesAt(
    segment.entryTime,
  );
  const soles: IAutoMovieVector3[] = outlines.flatMap(({ sole }) =>
    sole(opened),
  );
  const floor: number = Math.min(
    ...sides.flatMap((side) =>
      prepareHumanFootSockets(body, side)(opened).map(
        (socket) => socket.point.y,
      ),
    ),
  );
  const outlineDrop: number = Math.max(
    0,
    floor - Math.min(...soles.map((point) => point.y)),
  );
  const footStation: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    soles.reduce((sum, point) => AutoMovieEngineVector3.add(sum, point)),
    1 / soles.length,
  );
  const orbit: number = body.measure.stature / 2;
  const duration: number = segment.motion.end;
  const under: number = segment.offset + pass;
  const finish: number = segment.offset + duration;
  const handoff: number = segments.reduce(
    (next: number, part: IAutoMovieMotionHumanSegment): number =>
      part.entry > segment.entry && part.entryTime >= segment.entryTime
        ? Math.min(next, part.entryTime)
        : next,
    Infinity,
  );

  // Bound when the circular span overlaps the sole in the sagittal plane.
  // Its maximum rise there is the sagitta. Reserve a cable radius of clearance
  // on top of the gap already left below and above the cable centre.
  const depth: number =
    Math.max(
      ...soles.map((point) =>
        Math.abs(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, footStation),
            forward,
          ),
        ),
      ),
    ) + radius;
  // A span no wider than the soles' depth, or a hop too short to rise over
  // its sagitta, leaves no window for the cable to pass.
  if (depth >= orbit)
    refuse(subject, under, "the hop cannot clear the cable across the soles");
  const gripOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof humanHandPrepareFrame>
  > = {
    left: humanHandPrepareFrame(body, "left", "grip"),
    right: humanHandPrepareFrame(body, "right", "grip"),
  };
  const sagitta: number = orbit - Math.sqrt(orbit ** 2 - depth ** 2);
  const flight: number = land - lift;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const windowSquared: number =
    (flight / 2) ** 2 - (2 * (4 * radius + sagitta + outlineDrop)) / g;
  if (windowSquared <= 0)
    refuse(subject, under, "the hop cannot clear the cable across the soles");
  const safeHalfWindow: number = Math.sqrt(windowSquared);
  const maximumHalfTurn: number =
    (Math.PI * safeHalfWindow) / Math.asin(depth / orbit);
  const frontHalf: number = Math.min(under - segment.offset, maximumHalfTurn);
  const rearHalf: number = Math.min(finish - under, maximumHalfTurn);
  const halfHandle: number = handleLength / 2;
  const gripOffset: number = handleDiameter / 2 - REFERENCE_GRIP_RADIUS;
  const frontWaits: boolean = frontHalf < under - segment.offset;
  const rearWaits: boolean = rearHalf < finish - under;

  function sample(
    t: number,
  ): IAutoMovieMotionHumanRopeSkipPresentation.IFrame | undefined {
    if (
      t + SEAM_SECONDS < segment.entryTime ||
      t > segment.end ||
      handoff <= t + SEAM_SECONDS
    )
      return undefined;
    const bones: ReturnType<ReturnType<typeof performance.bones>> = bonesAt(t);
    const leftGrip: IAutoMovieMotionHumanHand.IFrame = gripOf.left(bones);
    const rightGrip: IAutoMovieMotionHumanHand.IFrame = gripOf.right(bones);
    const leftHandle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      leftGrip.point,
      AutoMovieEngineVector3.scale(leftGrip.normal, gripOffset),
    );
    const rightHandle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rightGrip.point,
      AutoMovieEngineVector3.scale(rightGrip.normal, gripOffset),
    );
    const l: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      leftHandle,
      AutoMovieEngineVector3.scale(leftGrip.forward, halfHandle),
    );
    const r: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rightHandle,
      AutoMovieEngineVector3.scale(rightGrip.forward, halfHandle),
    );
    const chord: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(l, r);
    const span: number = AutoMovieEngineVector3.length(chord);
    if (
      span <= 0 ||
      length <= span ||
      AutoMovieEngineVector3.dot(chord, left) <= 0
    )
      refuse(subject, t, "the cable cannot span the two handle tips");
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      chord,
      1 / span,
    );
    const mid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      l,
      r,
    )(0.5);
    const before: boolean = t < under;
    const u: number = Math.max(
      0,
      1 - Math.abs(t - under) / (before ? frontHalf : rearHalf),
    );
    // For a held overhead phase, match zero speed at u=0 and the linear
    // speed at u=1. The cubic u²(2-u) delays passage toward the soles.
    const progress: number = (before ? frontWaits : rearWaits)
      ? u * u * (2 - u)
      : u;
    const angle: number = Math.PI * (before ? progress : 2 - progress);
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { ...footStation, y: floor + 2 * radius + orbit * (1 + Math.cos(angle)) },
      AutoMovieEngineVector3.scale(forward, orbit * Math.sin(angle)),
    );
    const fromMid: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      center,
      mid,
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      fromMid,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(fromMid, axis),
      ),
    );
    const crossbar: IAutoMovieVector3 = AutoMovieEngineVector3.add(mid, offset);

    // L = w + sqrt((w - d)^2 + 4 r^2), where d joins the handle tips
    // and r is the perpendicular offset. The cable can bend at a tip.
    const width: number =
      (length + span) / 2 -
      (2 * AutoMovieEngineVector3.dot(offset, offset)) / (length - span);
    if (width <= 0)
      refuse(subject, t, "the cable is too short for the visible orbit");
    const half: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      axis,
      width / 2,
    );
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.add(crossbar, half);
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      crossbar,
      half,
    );
    if (Math.min(l.y, a.y, b.y, r.y) < floor + radius)
      refuse(subject, t, "the cord would penetrate the floor");

    // A projected sole box conservatively bounds every outline corner. Check
    // the height only on each cord segment's overlap with that footprint.
    const path: readonly IAutoMovieVector3[] = [l, a, b, r];
    if (Math.cos(angle) < 0) {
      const aX: number = AutoMovieEngineVector3.dot(a, left);
      const bX: number = AutoMovieEngineVector3.dot(b, left);
      const aZ: number = AutoMovieEngineVector3.dot(a, forward);
      const bZ: number = AutoMovieEngineVector3.dot(b, forward);
      for (const { side, sole } of outlines) {
        const foot: IAutoMovieVector3[] = sole(bones);
        const along: number[] = foot.map((point) =>
          AutoMovieEngineVector3.dot(point, forward),
        );
        const across: number[] = foot.map((point) =>
          AutoMovieEngineVector3.dot(point, left),
        );
        const low: number = Math.min(...foot.map((point) => point.y));
        const minZ: number = Math.min(...along) - radius;
        const maxZ: number = Math.max(...along) + radius;
        const minX: number = Math.min(...across) - radius;
        const maxX: number = Math.max(...across) + radius;
        const crossing: readonly [number, number] | null = clip(
          bZ,
          aZ,
          minZ + radius,
          maxZ - radius,
        );
        const spanning: boolean = bX <= minX && aX >= maxX;
        if (
          Math.abs(t - under) <= SEAM_SECONDS &&
          (crossing === null ||
            !spanning ||
            bX + (aX - bX) * crossing[0] > maxX ||
            bX + (aX - bX) * crossing[1] < minX)
        )
          refuse(
            subject,
            t,
            `the central cord misses the ${side} underpass`,
          );
        if (clip(aZ, bZ, minZ, maxZ) !== null && !spanning)
          refuse(
            subject,
            t,
            `the central cord does not span the ${side} sole`,
          );
        for (let i: number = 1; i < path.length; i++) {
          const start: IAutoMovieVector3 = path[i - 1]!;
          const end: IAutoMovieVector3 = path[i]!;
          const z: readonly [number, number] | null = clip(
            AutoMovieEngineVector3.dot(start, forward),
            AutoMovieEngineVector3.dot(end, forward),
            minZ,
            maxZ,
          );
          const x: readonly [number, number] | null = clip(
            AutoMovieEngineVector3.dot(start, left),
            AutoMovieEngineVector3.dot(end, left),
            minX,
            maxX,
          );
          if (x === null || z === null) continue;
          const from: number = Math.max(x[0], z[0]);
          const to: number = Math.min(x[1], z[1]);
          if (
            from <= to &&
            Math.max(
              start.y + (end.y - start.y) * from,
              start.y + (end.y - start.y) * to,
            ) +
              radius >=
              low
          )
            refuse(
              subject,
              t,
              `the cord cannot pass below the ${side} sole`,
            );
        }
      }
    }

    return {
      handles: {
        left: handle(leftHandle, leftGrip.forward),
        right: handle(rightHandle, rightGrip.forward),
      },
      cord: {
        subject,
        status: "derived",
        cordRadius: radius,
        surface: {
          domain: subject,
          step: 0,
          bounds: null,
          mesh: {
            positions: path.flatMap((point) => [point.x, point.y, point.z]),
            indices: null,
            normals: null,
            uvs: null,
            skin: null,
          },
        },
      },
    };
  }

  // Validate the decisive sample even when the host's frame grid skips it.
  // A trimmed turn that never enters the underpass has no such obligation.
  sample(under);
  return sample;
}

/**
 * Match the displayed-action seam precision in HumanSegmentPose.
 */
const SEAM_SECONDS: number = 1e-12;

/**
 * The 50 mm reference grip in AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces, in metres.
 */
const REFERENCE_GRIP_RADIUS: number = 0.025;

/**
 * The measured 7/8-inch barrel used by the standard rope archetype, in metres.
 */
const DEFAULT_HANDLE_DIAMETER: number = (7 / 8) * 0.0254;

/**
 * Project the sole's cited perimeter frames with the actual foot and toe bones.
 */
function prepareSolePoints(
  outline: readonly IAutoMovieHumanoidSurfaces.IFrame[],
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  const indices: number[] = outline.map(
    (frame: IAutoMovieHumanoidSurfaces.IFrame): number =>
      AutoMovieEngineBoneIndex[frame.bone],
  );
  const places: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  >[] = outline.map((frame: IAutoMovieHumanoidSurfaces.IFrame) =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    ),
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] =>
    places.map((place, k: number) => place(bones[indices[k]!]!).point);
}

/**
 * Clip one coordinate of a segment to a closed interval of its parameter.
 */
function clip(
  a: number,
  b: number,
  low: number,
  high: number,
): readonly [number, number] | null {
  if (a === b) return low <= a && a <= high ? [0, 1] : null;
  const enter: number = (low - a) / (b - a);
  const exit: number = (high - a) / (b - a);
  const from: number = Math.max(0, Math.min(enter, exit));
  const to: number = Math.min(1, Math.max(enter, exit));
  return from <= to ? [from, to] : null;
}

/**
 * Aim the circular barrel's +Z axis along the displayed grasp's wrapped axis.
 */
function handle(
  position: IAutoMovieVector3,
  exit: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return {
    position,
    rotation:
      exit.x === 0 && exit.y === 0 && exit.z < 0
        ? { x: 1, y: 0, z: 0, w: 0 }
        : AutoMovieEngineQuaternion.normalize({
            x: -exit.y,
            y: exit.x,
            z: 0,
            w: 1 + exit.z,
          }),
  };
}

/**
 * Report an infeasible emitted cable or a missed underpass on the film clock.
 */
function refuse(subject: string, t: number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "rope",
    value: { subject, seconds: t },
    reason,
    fix: "fit the cable to the performer and give both soles clearance",
  });
}
