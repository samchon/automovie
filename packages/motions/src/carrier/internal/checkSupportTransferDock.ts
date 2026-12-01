import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Check dock alignment at the transfer's keys: its entry and its trailing
 * touchdown, where the crossing foot's support changes. Admission reads the
 * props' frames at those keys only, as every check of a law runs at its keys
 * (`.agents/skills/motion/primitives/evaluation.md`); the film audit reads the
 * displayed frames between them.
 *
 * Each check reads what a camera would show of the feet standing on the two
 * rectangles. Stationary docking keeps each rectangle, its centre and its four
 * corners carried by its prop's motion since the entry, within a planted foot's
 * slip (`AutoMovieEngineFilmTolerance.SLIP`) of where it was; co-moving docking
 * keeps the deck's centre and corners within that slip of where the
 * platform's rigid motion carries them. A rectangle is level while its corners
 * lie within a rigid contact's press (`AutoMovieEngineFilmTolerance.RIGID`) of
 * its centre's height. A support whose reader proves rest is read once.
 * Parameter from: The source support and its prop's live world frame reader.
 * Parameter to: The destination support and its prop's live world frame reader.
 * Parameter start: The film second of entry.
 * Parameter end: Film seconds from entry until trailing touchdown.
 * Parameter coMoving: Compare alignment in the source frame when true, and in the
 * world otherwise.
 * If a key violates the selected dock alignment.
 */
export function checkSupportTransferDock(
  from: Endpoint,
  to: Endpoint,
  start: number,
  end: number,
  coMoving: boolean,
): void {
  const admission: AutoMovieEngineViolationCollector =
    new AutoMovieEngineViolationCollector();
  const frameFrom: ReturnType<typeof prepareCheckFrame> = prepareCheckFrame(
    admission,
    from,
  );
  const frameTo: ReturnType<typeof prepareCheckFrame> = prepareCheckFrame(
    admission,
    to,
  );
  const levelFrom: ReturnType<typeof prepareCheckLevel> =
    prepareCheckLevel(from);
  const levelTo: ReturnType<typeof prepareCheckLevel> = prepareCheckLevel(to);
  for (const [endpoint, checkFrame, checkLevel] of [
    [from, frameFrom, levelFrom],
    [to, frameTo, levelTo],
  ] as const) {
    checkFrame(endpoint.propFrame, start);
    checkFrame(
      { position: endpoint.origin, rotation: endpoint.rotation },
      start,
    );
    checkLevel(endpoint.rotation, start);
  }

  // The trailing touchdown is the key after the entry, which the checks above
  // read. A support proven at rest through touchdown keeps its entry frame.
  const time: number = start + end;
  const platform: IAutoMovieRigidTransform = from.rests
    ? from.propFrame
    : from.frame(time);
  const deck: IAutoMovieRigidTransform = to.rests
    ? to.propFrame
    : to.frame(time);
  frameFrom(platform, time);
  frameTo(deck, time);
  const carriedFrom: ReturnType<typeof prepareCarried> = prepareCarried(
    from,
    from,
  );
  const carriedTo: ReturnType<typeof prepareCarried> = prepareCarried(to, to);
  const nearFrom: ReturnType<typeof prepareNear> = prepareNear(from);
  const nearTo: ReturnType<typeof prepareNear> = prepareNear(to);
  if (!coMoving) {
    for (const [endpoint, frame, carry, level, near] of [
      [from, platform, carriedFrom, levelFrom, nearFrom],
      [to, deck, carriedTo, levelTo, nearTo],
    ] as const) {
      const now: IRectangle = carry(frame);
      level(now.rotation, time);
      if (!near(rectangle(endpoint), now))
        throw new AutoMovieMotionHumanRefusal({
          kind: "base",
          axis: endpoint.axis,
          value: time,
          feasible: null,
          reason: "A support moves before the trailing foot lands",
          fix: "Keep both props stationary through 82 percent of the transfer",
        });
    }
    return;
  }

  // The deck's rectangle where the platform's rigid motion carries it, and
  // where the deck's own motion has it.
  const expected: IRectangle = prepareCarried(to, from)(platform);
  const actual: IRectangle = carriedTo(deck);
  levelFrom(carriedFrom(platform).rotation, time);
  levelTo(actual.rotation, time);
  if (!nearTo(expected, actual))
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "to",
      value: time,
      feasible: null,
      reason: "The deck moves relative to the platform during the crossing",
      fix: "Keep the dock gap fixed in the platform frame through trailing touchdown",
    });
}

/*
 * The alternatives of `EndpointAxis`'s site.
 */
type EndpointAxis = "from" | "to";

/*
 * A named support rectangle and its owning prop's motion.
 */
interface Endpoint {
  /*
   * The transfer argument identifying the support.
   */
  axis: EndpointAxis;
  /*
   * Read the owning prop's world frame at a film second.
   */
  frame(seconds: number): IAutoMovieRigidTransform;
  /*
   * The owning prop's world frame at the transfer start.
   */
  propFrame: IAutoMovieRigidTransform;
  /*
   * Whether the prop is proven to stay at this frame through trailing
   * touchdown (`IAutoMovieMotionHumanPropReader.restsThrough`).
   */
  rests: boolean;
  /*
   * The rectangle's world origin at the transfer start, metres.
   */
  origin: IAutoMovieVector3;
  /*
   * The rectangle's world orientation at the transfer start.
   */
  rotation: IAutoMovieQuaternion;
  /*
   * The rectangle's local half-width, metres.
   */
  x: number;
  /*
   * The rectangle's local half-depth, metres.
   */
  z: number;
}

/*
 * A support rectangle's world centre and orientation.
 */
interface IRectangle {
  /*
   * Its centre, world metres.
   */
  origin: IAutoMovieVector3;
  /*
   * Its orientation, world.
   */
  rotation: IAutoMovieQuaternion;
}

/*
 * A rectangle at its entry.
 */
function rectangle(endpoint: Endpoint): IRectangle {
  return { origin: endpoint.origin, rotation: endpoint.rotation };
}

/*
 * A rectangle carried by a prop's rigid motion from its entry frame to
 * `frame`.
 * Parameter shape: The rectangle at entry.
 * Parameter carrier: The prop whose motion carries it, at entry.
 * Returns: A reader of the rectangle for that prop's frame at the key.
 */
function prepareCarried(
  shape: Endpoint,
  carrier: Endpoint,
): (frame: IAutoMovieRigidTransform) => IRectangle {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    carrier.propFrame.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shape.origin,
    carrier.propFrame.position,
  );
  return (frame: IAutoMovieRigidTransform): IRectangle => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      inverse,
    );
    return {
      origin: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, shape.rotation),
    };
  };
}

/*
 * Whether two placements of one rectangle keep its centre and four corners
 * within a planted foot's slip of each other.
 */
function prepareNear(
  extent: Endpoint,
): (a: IRectangle, b: IRectangle) => boolean {
  const corners: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    ...[-extent.x, extent.x].flatMap((x: number): IAutoMovieVector3[] =>
      [-extent.z, extent.z].map((z: number): IAutoMovieVector3 => ({ x, y: 0, z })),
    ),
  ];
  return (a: IRectangle, b: IRectangle): boolean =>
    corners.every(
      (corner: IAutoMovieVector3): boolean =>
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(
            a.origin,
            AutoMovieEngineQuaternion.rotateVector(a.rotation, corner),
          ),
          AutoMovieEngineVector3.add(
            b.origin,
            AutoMovieEngineQuaternion.rotateVector(b.rotation, corner),
          ),
        ) <= AutoMovieEngineFilmTolerance.SLIP,
    );
}

/*
 * Require a unit rotation before quaternion products.
 */
function prepareCheckFrame(
  admission: AutoMovieEngineViolationCollector,
  endpoint: Endpoint,
): (frame: IAutoMovieRigidTransform, t: number) => void {
  return (frame: IAutoMovieRigidTransform, t: number): void => {
    admission.unitQuaternion("rotation", frame.rotation, "Support rotation");
    if (admission.items.length !== 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: endpoint.axis,
        value: t,
        feasible: null,
        reason: "A support frame has a non-unit rotation",
        fix: "Provide unit quaternions on the film clock",
      });
  };
}

/*
 * Require the rectangle level: its farthest corner within a rigid contact's
 * press of its centre's height, `hypot(x, z) sin(tilt)`.
 */
function prepareCheckLevel(
  endpoint: Endpoint,
): (rotation: IAutoMovieQuaternion, t: number) => void {
  const radius: number = Math.hypot(endpoint.x, endpoint.z);
  return (rotation: IAutoMovieQuaternion, t: number): void => {
    const up: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    }).y;
    const tilt: number = Math.sqrt(Math.max(0, 1 - up * up));
    if (up <= 0 || radius * tilt > AutoMovieEngineFilmTolerance.RIGID)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: endpoint.axis,
        value: t,
        feasible: null,
        reason: "A support rectangle is tilted",
        fix: "Keep both support rectangles level through the crossing",
      });
  };
}
