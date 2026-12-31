import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IMoving } from "../frame-moving/IMoving";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IImpactBody } from "./IImpactBody";
import type { IPushed } from "./IPushed";

/**
 * Keep what strikes a body from running into it when the body leaves slower than the impact sends it.
 *
 * An impact gives both sides their speeds together. A stated departure then replaces that of the struck
 * side alone. Where this one goes slower along the normal than the impact would send it, the
 * striking side still closes in on it. That rest is an impact without a rebound against a body that
 * nothing can move. It reaches what holds the striking side as any other impact does.
 *
 * @param request The impact as it was resolved.
 * @param bodies The bodies in the order of the request.
 * @param impact What it gives without the stated departures.
 * @param departures The stated departure of each struck body, by its number in the staging.
 * @returns The second impact, or `null` when every struck body leaves as fast as the impact sends it.
 */
export function followDeparture(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  request: AutoMoviePhysicsImpact.IProps,
  bodies: readonly IImpactBody[],
  impact: AutoMoviePhysicsImpact.IImpact,
  departures: ReadonlyMap<number, IPushed>,
): IAutoMovieStagingResult<IFollowed | null> {
  const leaving: ReadonlyMap<number, ILeaving> = new Map(
    bodies.flatMap(({ pose, links }, index): readonly (readonly [number, ILeaving])[] => {
      const asked: IPushed | undefined = departures.get(pose.body);
      if (asked === undefined) return [];
      // `asked.push / asked.mass` is the centre-of-mass velocity change, even when
      // `asked.at` is offset to a sphere's surface to induce spin.
      const centre: IAutoMovieVector3 = centreOf(links, asked.at);
      const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        centre,
        pose.root.position,
      );
      const linear: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        speedOfPoint(pose.velocity, arm),
        asked.push,
        1 / asked.mass,
      );
      const angular: IAutoMovieVector3 = asked.angular ??
        impact.bodies[index]!.angular;
      return [[index, { at: centre, velocity: { linear, angular } }]];
    }),
  );
  const isSlower = ({ a, b, point, normal, response }: AutoMoviePhysicsImpact.ITouch): boolean => {
    if (response === null) return false;
    const stated: ILeaving | undefined = leaving.get(b.body);
    if (stated === undefined || !a.answers) return false;
    const given: IAutoMovieVector3 = speedOfPoint(
      impact.bodies[b.body]!,
      AutoMovieGeometryVector3.subtract(point, bodies[b.body]!.pose.root.position),
    );
    return AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(speedAt(stated, point), given),
      normal,
    ) < 0;
  };
  if (!request.touches.some(isSlower)) return { success: true, value: null };

  const moved: AutoMoviePhysicsImpact.IBody[] = [];
  for (const [index, { body, links, joints, pose }] of bodies.entries()) {
    const stated: ILeaving | undefined = leaving.get(index);
    if (stated !== undefined) {
      moved.push({
        ...body,
        root: "keeps",
        freedoms: body.freedoms.map((one) => ({ ...one, state: "stiff" })),
        links: links.map((link) => ({
          ...link,
          linear: speedAt(stated, link.origin),
          angular: stated.velocity.angular,
        })),
      });
      continue;
    }
    const after: AutoMoviePhysicsImpact.IAfter = impact.bodies[index]!;
    const rates: Float64Array = pose.rates.slice();
    for (const [freedom, { coordinate, scale }] of joints.entries())
      if (body.freedoms[freedom]!.state !== "stiff")
        rates[coordinate] = after.rates[freedom]! / scale;
    const swept: ReturnType<typeof passes.sweepTree> = passes.sweepTree({
      rig: staging.bodies[pose.body]!.rig,
      pose: {
        ...pose,
        velocity: { linear: after.linear, angular: after.angular },
        rates,
      },
      want: { velocities: true },
    });
    if (!swept.success) return swept;
    const { velocities } = swept.value;
    moved.push({
      ...body,
      links: links.map((link, number) => ({
        ...link,
        ...velocityOfLink(velocities!, number),
      })),
    });
  }
  const again: AutoMoviePhysicsImpact.IProps = {
    ...request,
    bodies: moved,
    touches: request.touches.map((touch) => {
      const aLeaves: boolean = leaving.has(touch.a.body);
      const bLeaves: boolean = leaving.has(touch.b.body);
      if (!aLeaves && !bLeaves) return touch;
      return {
        ...touch,
        a: aLeaves ? { ...touch.a, answers: false } : touch.a,
        b: bLeaves ? { ...touch.b, answers: false } : touch.b,
        response: touch.response && {
          ...touch.response,
          restitution: 0,
          stated: true,
        },
      };
    }),
  };
  // The bodies that leave stand firm here, so its rounds and holds can end otherwise than the first ones.
  const resolved: ReturnType<typeof AutoMoviePhysicsImpact.resolve> = AutoMoviePhysicsImpact.resolve(again);
  const { value } = resolved;
  return {
    success: true,
    value: {
      request: again,
      findings: findingsOf(resolved),
      impact: {
        ...value,
        bodies: impact.bodies.map((given, index) =>
          leaving.has(index) ? given : value.bodies[index]!,
        ),
      },
    },
  };
}

/** How a struck body leaves as it is stated. */
interface ILeaving {
  /** The point whose speed is stated, metres in the world. */
  readonly at: IAutoMovieVector3;

  /** Metres per second of that point and degrees per second. */
  readonly velocity: IMoving["velocity"];
}

/** What a second impact did. */
interface IFollowed {
  readonly request: AutoMoviePhysicsImpact.IProps;

  /** What is wrong with it, by the numbers of its request. The first impact may have told some of it. */
  readonly findings: readonly IPasses.IFinding[];

  /** Its pushes, with the speeds of all bodies behind both. A struck one keeps what the first gave it. */
  readonly impact: AutoMoviePhysicsImpact.IImpact;
}

/** Metres per second of a point that goes along with a body that leaves. */
function speedAt(
  { at, velocity }: ILeaving,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return speedOfPoint(velocity, AutoMovieGeometryVector3.subtract(point, at));
}

/** Mass-weighted centre of a body's links, or `fallback` when no link carries positive mass. */
function centreOf(
  links: readonly IImpactBody.ILink[],
  fallback: IAutoMovieVector3,
): IAutoMovieVector3 {
  let mass: number = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const link of links) {
    if (link.mass === null || link.mass <= 0) continue;
    mass += link.mass;
    x += link.mass * link.centre.x;
    y += link.mass * link.centre.y;
    z += link.mass * link.centre.z;
  }
  return mass > 0
    ? { x: x / mass, y: y / mass, z: z / mass }
    : fallback;
}
