import type {
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { identity } from "../rotation/quaternion/identity";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { shortestArcBetween } from "../rotation/shortestArcBetween";

/**
 * State the axes of a supplied joint as links that each move by one axis.
 *
 * A joint of parts turns about or slides along the +Y of its own frame, so each link is
 * turned until its +Y is the supplied direction. The last link carries what the supplied
 * child carried and keeps its id.
 *
 * @param rest The supplied joint frame in the frame of the link that carries the chain.
 * @param allocate Gives a link between the parent and the child a free id.
 * @returns The links from the parent to the child, and the supplied child frame in the last
 *   one, or null where both are the same.
 */
export function chainSuppliedAxes(
  joint: Pick<IAutoMovieModelProducts.IJoint, "id" | "axes" | "motion">,
  rest: IAutoMovieTransform,
  allocate: (id: string) => string,
): {
  readonly links: readonly IAxisLink[];
  readonly child: IAutoMovieTransform | null;
} {
  // A stated motion counts from the joint frame, and a product stands at its homes already.
  const counted: boolean = joint.motion?.type === "axes";
  const axes: readonly IAutoMovieRigAxis[] =
    joint.motion?.type === "axes" ? joint.motion.axes : axesOf(joint.axes);
  const links: IAxisLink[] = [];
  /** The turn of the last link from the supplied frame. */
  let turn: IAutoMovieQuaternion = identity();
  for (const [index, axis] of axes.entries()) {
    const next: IAutoMovieQuaternion = isUp(axis.direction)
      ? identity()
      : shortestArcBetween({ x: 0, y: 1, z: 0 }, axis.direction);
    const within: IAutoMovieTransform = turned(
      index === 0 ? next : multiply(inverse(turn), next),
    );
    const slides: boolean = axis.motion === "slide";
    const zero: IAutoMovieTransform =
      index > 0 ? within : isUp(axis.direction) ? rest : compose(rest, within);
    links.push({
      id: index === axes.length - 1 ? joint.id : allocate(`${joint.id}#${axis.id}`),
      axis: axis.id,
      supplied: zero,
      rest: counted && axis.rest !== 0 ? compose(zero, gone(slides, axis.rest)) : zero,
      home: axis.rest,
      kind: slides ? "slide" : "hinge",
      unit: slides ? "m" : "deg",
      range: axis.range && [axis.range.least, axis.range.most],
      stated: statedOf(axis),
    });
    turn = next;
  }
  const last: IAutoMovieRigAxis | undefined = axes.at(-1);
  return {
    links,
    child: last === undefined || isUp(last.direction) ? null : turned(inverse(turn)),
  };
}

/** One link of the chain. */
interface IAxisLink {
  readonly id: string;

  /** Id of its axis in the supplied joint. */
  readonly axis: string;

  /** Its frame in that of the link before it or of the carrier, as the supplied drawings lie. */
  readonly supplied: IAutoMovieTransform;

  /** The same frame at `home`, where the assembled model rests. */
  readonly rest: IAutoMovieTransform;

  /** Coordinate at rest, in `unit`. */
  readonly home: number;
  readonly kind: "hinge" | "slide";
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;

  /** What the axis states beside its range and its rest, or null for nothing. */
  readonly stated: Partial<IAutoMovieRigFreedom> | null;
}

function turned(rotation: IAutoMovieQuaternion): IAutoMovieTransform {
  return of({ x: 0, y: 0, z: 0 }, rotation);
}

/** Where a link goes along or about its +Y, by metres or degrees. */
function gone(slides: boolean, value: number): IAutoMovieTransform {
  return slides
    ? of({ x: 0, y: value, z: 0 }, identity())
    : turned(prepareAxisAngle({ x: 0, y: 1, z: 0 })(value));
}

function isUp({ x, y, z }: IAutoMovieVector3): boolean {
  return x === 0 && z === 0 && y > 0;
}

function statedOf(axis: IAutoMovieRigAxis): Partial<IAutoMovieRigFreedom> | null {
  const {
    id: _id,
    motion: _motion,
    direction: _direction,
    range: _range,
    rest: _rest,
    ...costs
  } = axis;
  return Object.keys(costs).length === 0 ? null : costs;
}

/** A product lists its axes from the child to the parent. */
function axesOf(
  axes: readonly IAutoMovieModelProducts.IAxis[],
): readonly IAutoMovieRigAxis[] {
  return axes
    .map((axis): IAutoMovieRigAxis => ({
      id: axis.channel,
      motion: axis.unit === "m" ? "slide" : "turn",
      direction: axis.direction,
      range: axis.range && { least: axis.range[0], most: axis.range[1] },
      rest: axis.home ?? 0,
    }))
    .reverse();
}
