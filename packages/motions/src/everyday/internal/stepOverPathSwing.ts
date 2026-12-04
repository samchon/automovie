import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanClearancePath } from "../../internal/pose-clearance/prepareHumanClearancePath";
import { HUMAN_FOOT_SOCKETS } from "../../internal/foot-support/HUMAN_FOOT_SOCKETS";
import type { IHumanFramePrepared } from "../../internal/stair-contact/IHumanFramePrepared";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../internal/foot-support/prepareHumanFootPivot";
import { prepareHumanFootPoint } from "../../internal/dance-choreography/prepareHumanFootPoint";
import { prepareHumanFootRotation } from "../../internal/foot-support/prepareHumanFootRotation";
import type { HumanObstacle } from "./HumanObstacle";
import { stepOver } from "./stepOver";
import type { stepOverPath } from "./stepOverPath";

/*
 * A step over's swings (`stepOverPath`): the heights each sole must clear over
 * the obstacle and the floor either side, a foot pitched about its flat ball,
 * the lead sockets' approach and departure ramps, and each swing's shortest
 * path over them, the taut string over the obstacle
 * (`AutoMovieMotionHumanClearance`), the foot leveling and the lead toes
 * lifting as they pass the near side. Read from the crossing's body, feet,
 * obstacle, frame and footprints.
 * Parameter scope: What the crossing's swings are laid from.
 * Returns: The swing readers.
 */
export function stepOverPathSwing(
  scope: stepOverPathSwing.IScope,
): stepOverPathSwing.ISwing {
  const {
    body,
    obstacle,
    origin,
    framed,
    near,
    far,
    ground,
    lead,
    trail,
    feet,
    end,
    heading,
    pitched,
    flat,
  }: stepOverPathSwing.IScope = scope;
  // Each swing takes the shortest path over what its sole must clear, the
  // taut string over the obstacle (`AutoMovieMotionHumanClearance`): every
  // sole point over the obstacle at least `MARGIN` above its top and every
  // other one on or above the floor. The trail foot leaves from its ball,
  // pitched as the pelvis left it, and levels by the time its toe reaches
  // the near side; the lead foot lifts its toes by up to `TOE_UP` as its
  // toe passes over the near side and is level again once its heel does,
  // so the ankle need not rise as high as a level foot's.
  // The lead sole clears the top by `MARGIN`, the trail sole by `TRAIL`.
  const top: Record<AutoMovieHumanSide, number> = {
    left:
      obstacle.at.y -
      origin.y +
      obstacle.height +
      (lead === "left" ? stepOver.MARGIN : stepOver.TRAIL),
    right:
      obstacle.at.y -
      origin.y +
      obstacle.height +
      (lead === "right" ? stepOver.MARGIN : stepOver.TRAIL),
  };
  function prepareHeeled(
    side: AutoMovieHumanSide,
  ): (
    ankle: IAutoMovieVector3,
    pitch: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement {
    const laid: stepOverPath.IPlan["flat"][AutoMovieHumanSide] = flat[side];
    const point: FootPoint = prepareHumanFootPoint(body, side, "mtp")();
    const rock: RockFoot = prepareHumanFootPivot(body, side, "mtp")(
      point(laid(feet[side])),
      heading(side),
    );
    return (
      ankle: IAutoMovieVector3,
      pitch: number,
    ): IAutoMovieMotionHumanFoot.IPlacement =>
      pitch === 0 ? laid(ankle) : rock(pitch, point(laid(ankle)));
  }
  const heeled: stepOverPath.IPlan["heeled"] = {
    left: prepareHeeled("left"),
    right: prepareHeeled("right"),
  };
  const flatBall: IAutoMovieVector3 = prepareHumanFootPoint(body, trail, "ball")()(
    flat[trail]({ x: 0, y: 0, z: 0 }),
  );
  const flexedBall: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, trail, "ball");
  const turnTrail: ReturnType<typeof prepareHumanFootRotation> = pitched[trail];
  const landingRocker: stepOverPath.IPlan["landingRocker"] = (
    ankle,
    pitch,
    rotation = turnTrail(pitch),
  ): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(ankle, flatBall),
      AutoMovieEngineQuaternion.rotateVector(
        rotation,
        flexedBall(Math.max(0, -pitch)),
      ),
    ),
    rotation,
  });
  function prepareSurface(side: AutoMovieHumanSide): (z: number) => number {
    const height: number = top[side];
    return (z: number): number =>
      z >= near && z <= far ? height : z > far ? ground : 0;
  }
  const surface: stepOverPathSwing.ISwing["surface"] = {
    left: prepareSurface("left"),
    right: prepareSurface("right"),
  };
  const sockets: Record<AutoMovieHumanSide, FootPoint[]> = {
    left: HUMAN_FOOT_SOCKETS.map(
      (point: IAutoMovieMotionHumanFoot.Socket): FootPoint =>
        prepareHumanFootPoint(body, "left", point)(),
    ),
    right: HUMAN_FOOT_SOCKETS.map(
      (point: IAutoMovieMotionHumanFoot.Socket): FootPoint =>
        prepareHumanFootPoint(body, "right", point)(),
    ),
  };
  function prepareSole(
    side: AutoMovieHumanSide,
  ): (pitch: number) => IAutoMovieMotionHumanClearance.IPoint[] {
    const turned: ReturnType<typeof prepareHumanFootRotation> = pitched[side];
    const points: FootPoint[] = sockets[side];
    return (pitch: number): IAutoMovieMotionHumanClearance.IPoint[] => {
      const foot: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: origin,
        rotation: turned(pitch),
      };
      return points.map(
        (point: FootPoint): IAutoMovieMotionHumanClearance.IPoint => {
          const at: IAutoMovieVector3 = framed.local(point(foot));
          return { z: at.z, y: at.y };
        },
      );
    };
  }
  const sole: Record<
    AutoMovieHumanSide,
    (pitch: number) => IAutoMovieMotionHumanClearance.IPoint[]
  > = {
    left: prepareSole("left"),
    right: prepareSole("right"),
  };
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const prepareSmooth: stepOverPath.IPlan["prepareSmooth"] = (
    a: number,
    b: number,
  ): ((x: number) => number) =>
    b <= a
      ? (x: number): number => (x >= b ? 1 : 0)
      : (x: number): number =>
          share(Math.min(1, Math.max(0, (x - a) / (b - a))));
  // A foot that leaves pitched levels as its toe comes up to the near
  // side, or as it rises to the obstacle's top where its toe starts at the
  // near side and has no way along to level over: whichever is further.
  // Leveling sooner only lifts a toes-down toe, so the required heights,
  // read along the way alone, stay cleared.
  function pitches(
    side: AutoMovieHumanSide,
    start: number,
    from: number,
  ): (z: number, rise?: number) => number {
    const level: IAutoMovieMotionHumanClearance.IPoint[] = sole[side](0);
    const toe: number = near - level[2]!.z;
    const heel: number = near - level[0]!.z;
    const reaching: ((z: number) => number) | undefined =
      toe > from ? prepareSmooth(from, toe) : undefined;
    const passing: (z: number) => number = prepareSmooth(toe, heel);
    const leading: boolean = side === lead;
    return (z: number, rise: number = 0): number => {
      const along: number = reaching === undefined ? 0 : reaching(z);
      return (
        start * (1 - Math.max(along, rise)) +
        (leading ? stepOver.TOE_UP * (along - passing(z)) : 0)
      );
    };
  }
  const trailRadius: number = Math.max(
    ...HUMAN_FOOT_SOCKETS.map((socket): number =>
      AutoMovieEngineVector3.length(
        prepareHumanFootOffset(body, trail, socket)(),
      ),
    ),
  );
  const departure: number = heeled[trail](feet[trail], -stepOver.PUSH).ankle.y;
  const summit: number = origin.y + top[trail] + trailRadius;
  // The approach and departure join each lead socket's flat footprints to
  // full clearance. Round both ramps up to the plateau with a quadratic
  // Bezier whose middle control is at the top, approaching it at zero slope.
  const leadTop: number = top[lead];
  function ramp(floor: number, share: number): number {
    const u: number = Math.max(0, share);
    return floor + (leadTop - floor) * u * (2 - u);
  }
  function envelope(
    socket: IAutoMovieMotionHumanFoot.Socket,
  ): (z: number) => number {
    const point: FootPoint = prepareHumanFootPoint(body, lead, socket)();
    const start: number = framed.local(point(flat[lead](feet[lead]))).z;
    const finish: number = framed.local(point(flat[lead](end[lead]))).z;
    return (z: number): number => {
      if (z < near)
        return near > start
          ? ramp(0, (z - start) / (near - start))
          : 0;
      if (z > far)
        return finish > far ? ramp(ground, (finish - z) / (finish - far)) : ground;
      return leadTop;
    };
  }
  const envelopes: Record<
    IAutoMovieMotionHumanFoot.Socket,
    (z: number) => number
  > = {
    heel: envelope("heel"),
    ball: envelope("ball"),
    toe: envelope("toe"),
  };
  // The lead's ramps in the order of its sole's points.
  const ramps: ((z: number) => number)[] = HUMAN_FOOT_SOCKETS.map(
    (socket: IAutoMovieMotionHumanFoot.Socket): ((z: number) => number) =>
      envelopes[socket],
  );
  function path(
    side: AutoMovieHumanSide,
    start: number,
  ): (u: number) => IAutoMovieMotionHumanFoot.IPlacement {
    const a: IAutoMovieVector3 = framed.local(
      heeled[side](feet[side], start).ankle,
    );
    const pitch: (z: number, rise?: number) => number = pitches(
      side,
      start,
      a.z,
    );
    const height: number = top[side];
    const leveling: (y: number) => number = prepareSmooth(a.y, height);
    const soled: (pitch: number) => IAutoMovieMotionHumanClearance.IPoint[] =
      sole[side];
    const surfaced: (z: number) => number = surface[side];
    const turned: ReturnType<typeof prepareHumanFootRotation> = pitched[side];
    const leading: boolean = side === lead;
    const b: IAutoMovieVector3 = framed.local(end[side]);
    const across: number = b.x - a.x;
    const forward: number = Math.max(1e-9, b.z - a.z);
    // The folded trail shank turns the foot through a large arc. Its
    // measured ankle-to-socket radius bounds every pitch and heading.
    const line: ReturnType<typeof prepareHumanClearancePath> =
      prepareHumanClearancePath(
        { z: a.z, y: a.y },
        { z: b.z, y: b.y },
        (z: number): number => {
          let clear: number = -Infinity;
          // The lead also clears its sockets' approach and departure ramps
          // here, so the correction rounds never take hold mid-swing and
          // kink its path.
          soled(pitch(z)).forEach(
            (point: IAutoMovieMotionHumanClearance.IPoint, k: number): void => {
              clear = Math.max(
                clear,
                surfaced(z + point.z) - point.y,
                leading ? ramps[k]!(z + point.z) - point.y : -Infinity,
              );
            },
          );
          if (leading) return clear;
          const gap: number = Math.max(near - z, z - far, 0);
          return gap < trailRadius
            ? Math.max(
                clear,
                height + Math.sqrt(trailRadius * trailRadius - gap * gap),
              )
            : clear;
        },
      );
    return (u: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const at: IAutoMovieMotionHumanClearance.IPoint = line(
        share(Math.min(1, Math.max(0, u))),
      );
      return {
        ankle: framed.point({
          x: a.x + (across * (at.z - a.z)) / forward,
          y: at.y,
          z: at.z,
        }),
        rotation: turned(pitch(at.z, leveling(at.y))),
      };
    };
  }

  return {
    top,
    heeled,
    landingRocker,
    surface,
    prepareSmooth,
    departure,
    summit,
    envelopes,
    path,
  };
}

/*
 * A foot's socket point at a placement, the toes' flexion fixed
 * (`prepareHumanFootPoint`).
 */
type FootPoint = ReturnType<ReturnType<typeof prepareHumanFootPoint>>;

/* A foot pivot's placement reader with its body and heading prepared. */
type RockFoot = ReturnType<ReturnType<typeof prepareHumanFootPivot>>;

/*
 * What a step over's swings read and what they are.
 */
export namespace stepOverPathSwing {
  /*
   * What a crossing lays its swings from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The obstacle.
     */
    obstacle: HumanObstacle.IObstacle;

    /*
     * The feet's middle on the floor.
     */
    origin: IAutoMovieVector3;

    /*
     * The crossing's frame.
     */
    framed: IHumanFramePrepared;

    /*
     * The obstacle's near side along the heading, metres.
     */
    near: number;

    /*
     * The obstacle's far side along the heading, metres.
     */
    far: number;

    /*
     * The landing surface's height, metres.
     */
    ground: number;

    /*
     * The leading foot.
     */
    lead: AutoMovieHumanSide;

    /*
     * The trailing foot.
     */
    trail: AutoMovieHumanSide;

    /*
     * The starting ankles.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * The ending ankles.
     */
    end: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * A foot's heading.
     * Parameter side: The foot.
     * Returns: The heading, degrees.
     */
    heading: (side: AutoMovieHumanSide) => number;

    /*
     * Each foot's pitched rotation (`prepareHumanFootRotation`).
     */
    pitched: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootRotation>
    >;

    /*
     * Each foot flat (`stepOverPath.IPlan.flat`).
     */
    flat: stepOverPath.IPlan["flat"];
  }

  /*
   * The swing readers.
   */
  export interface ISwing {
    /*
     * The height each sole clears over the obstacle, from the floor, metres.
     */
    top: Record<AutoMovieHumanSide, number>;

    /*
     * Each foot pitched about its flat ball (`stepOverPath.IPlan.heeled`).
     */
    heeled: stepOverPath.IPlan["heeled"];

    /** The trail foot rocked about its displayed ball during landing. */
    landingRocker: stepOverPath.IPlan["landingRocker"];

    /*
     * The surface each foot's sole is over along the heading.
     * Parameter z: The distance along the heading, metres.
     * Returns: The surface's height, metres.
     */
    surface: Record<AutoMovieHumanSide, (z: number) => number>;

    /*
     * The bounded minimum-jerk share (`stepOverPath.IPlan.prepareSmooth`).
     */
    prepareSmooth: stepOverPath.IPlan["prepareSmooth"];

    /*
     * The trail ankle's height as it leaves, metres.
     */
    departure: number;

    /*
     * The trail ankle's height over the obstacle, metres.
     */
    summit: number;

    /*
     * Each lead socket's least height along the heading.
     */
    envelopes: Record<IAutoMovieMotionHumanFoot.Socket, (z: number) => number>;

    /*
     * A foot's swing from a pitch.
     * Parameter side: The foot.
     * Parameter start: The foot's pitch as it leaves, degrees.
     * Returns: The foot at a share of the swing.
     */
    path: (
      side: AutoMovieHumanSide,
      start: number,
    ) => (u: number) => IAutoMovieMotionHumanFoot.IPlacement;
  }
}
