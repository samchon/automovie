import type {
  IAutoMovieModelAnchor,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quadraticRoots } from "../../polynomial-roots/quadraticRoots";
import { prepareDirection } from "../../rigid-transforms/rigidTransform/prepareDirection";
import { prepareLocalDirection } from "../../rigid-transforms/rigidTransform/prepareLocalDirection";
import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import { UP } from "../../vectors/vector3/UP";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelContext } from "../IModelContext";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { orientModelAnchor } from "../orientModelAnchor";
import { placeModelAnchor } from "../placeModelAnchor";
import { supportModelSolid } from "../shapes/supportModelSolid";
import type { IModelClip } from "./IModelClip";
import type { IModelCrossing } from "./IModelCrossing";
import { clipModelSolid } from "./clipModelSolid";
import type { IModelPlacement } from "./IModelPlacement";
import { placeModelPart } from "./placeModelPart";
import type { IModelProjection } from "./IModelProjection";
import { projectModelSolid } from "./projectModelSolid";

/** An anchor that starts at a `cast`, the `nearest` or the `farthest` point. */
type IQuery = Pick<
  IAutoMovieModelAnchor,
  "part" | "cast" | "nearest" | "farthest"
>;

/** A point on a solid's surface. */
interface IFound extends Pick<IModelProjection, "point" | "normal"> {
  /** What decides between solids, metres. */
  readonly reach: number;
}

/**
 * The starting frame, in the model, of an anchor found by a `cast`, the
 * `nearest` or the `farthest` point of its part.
 *
 * Over several solids the first entry, the last exit, the nearest and the
 * farthest point count, as `RayCast for Compound` of Parry `b3c3584ce9`
 * (`src/query/ray/ray_composite_shape.rs`) keeps the first entry and
 * `point_composite_shape.rs` the nearest point.
 *
 * @throws {Error} If a part is not placed or has no solid, or the line ends
 *   nowhere.
 */
export function queryModelAnchor(
  context: IModelContext,
  anchor: IQuery,
): IAutoMovieRigidTransform {
  const { part: name, cast, nearest, farthest } = anchor;
  const part: IModelPlacement =
    name === null
      ? { frame: MODEL_ORIGIN, solids: [] }
      : placeModelPart(context, name);
  if (cast !== undefined) return castLine(context, name, part, cast);
  if (part.solids.length === 0)
    throw new Error(
      name === null
        ? "the model's own frame has no surface"
        : `"${name}" has no solid surface`,
    );
  if (nearest !== undefined) {
    const from: IAutoMovieVector3 = placeModelAnchor(context, nearest).position;
    return face(
      part,
      least(
        part.solids.map(([solid, frame]) => project(solid, frame, from)),
      )!,
    );
  }
  const toward: IAutoMovieVector3 = aim(farthest!);
  return {
    position: least(
      part.solids.map(([solid, frame]): IFound => {
        const point: IAutoMovieVector3 = preparePoint(frame)(
          supportModelSolid(solid, prepareLocalDirection(frame)(toward)),
        );
        return { point, normal: toward, reach: -dot(point, toward) };
      }),
    )!.point,
    rotation: part.frame.rotation,
  };
}

function castLine(
  context: IModelContext,
  name: string | null,
  part: IModelPlacement,
  cast: IAutoMovieModelAnchor.ICast,
): IAutoMovieRigidTransform {
  const start: IAutoMovieRigidTransform = placeModelAnchor(context, cast.from);
  const toward: IAutoMovieVector3 = aim(
    cast.toward === undefined
      ? rotateVector(start.rotation, UP)
      : "to" in cast.toward
        ? subtract(
            placeModelAnchor(context, cast.toward.to).position,
            start.position,
          )
        : cast.toward,
  );
  const stop: IAutoMovieModelAnchor.ICast["stop"] = cast.stop ?? "enter";
  if (typeof stop === "string") {
    const found: IFound | null = least(
      part.solids.map(([solid, frame]) =>
        meet(solid, frame, start.position, toward, stop),
      ),
    );
    if (found === null)
      throw new Error(
        name === null
          ? "the model's own frame has no surface for a line to meet"
          : `the line ${stop === "enter" ? "meets" : "leaves"} no surface of "${name}"`,
      );
    return face(part, found);
  }
  // The first of several ends the line reaches, as Parry `b3c3584ce9`
  // (`src/query/ray/ray_composite_shape.rs`, `cast_local_ray`) keeps the best
  // time of impact over a composite's parts.
  if (Array.isArray(stop)) {
    if (stop.length === 0) throw new Error("its line lists no stop to end at");
    let first: IAutoMovieRigidTransform | null = null;
    let nearest: number = Infinity;
    for (const one of stop) {
      let reach: number | null;
      let rotation: IAutoMovieQuaternion = part.frame.rotation;
      if ("plane" in one) {
        if (one.behind !== undefined)
          throw new Error(
            "a stop among several ends the line ahead of its start, so it states no `behind`",
          );
        const plane: IAutoMovieRigidTransform = placeModelAnchor(context, one.plane);
        reach = aheadOfPlane(start.position, toward, plane);
        rotation = plane.rotation;
      } else
        reach = aheadOfDistance(
          start.position,
          toward,
          placeModelAnchor(context, one.from).position,
          one.distance,
        );
      if (reach === null || !(reach < nearest)) continue;
      nearest = reach;
      first = { position: addScaled(start.position, toward, reach), rotation };
    }
    if (first === null) throw new Error("its line reaches none of its stops");
    return first;
  }
  if ("plane" in stop) {
    const plane: IAutoMovieRigidTransform = placeModelAnchor(
      context,
      stop.plane,
    );
    return {
      position: addScaled(
        start.position,
        toward,
        reachPlane(start.position, toward, plane, stop.behind === true),
      ),
      rotation: plane.rotation,
    };
  }
  return {
    position: addScaled(
      start.position,
      toward,
      reachDistance(
        start.position,
        toward,
        placeModelAnchor(context, stop.from).position,
        stop.distance,
      ),
    ),
    rotation: part.frame.rotation,
  };
}

/**
 * Where a line meets a plane, as `ray_toi_with_halfspace` of Parry `b3c3584ce9`
 * (`src/query/ray/ray_halfspace.rs`) finds it on a ray. Over the whole line it
 * may lie behind the start, as `ParametrizedLine::intersectionParameter` of
 * Eigen (`Eigen/src/Geometry/ParametrizedLine.h`) returns a signed distance.
 */
function reachPlane(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
  behind: boolean,
): number {
  const reach: number | null = acrossPlane(from, toward, plane);
  if (reach === null)
    throw new Error("the line runs along the plane it should end at");
  if (!behind && !(reach >= 0))
    throw new Error(
      "the plane the line should end at lies behind its start; state `behind` for the whole line",
    );
  return reach;
}

/** The signed reach of a line to a plane, or `null` along it. */
function acrossPlane(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
): number | null {
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  const pace: number = dot(normal, toward);
  if (Math.abs(pace) <= TRANSFORM_TOLERANCE) return null;
  return dot(normal, subtract(plane.position, from)) / pace;
}

/** The reach of a line to a plane ahead of its start, or `null`. */
function aheadOfPlane(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
): number | null {
  const reach: number | null = acrossPlane(from, toward, plane);
  return reach !== null && reach >= 0 ? reach : null;
}

/**
 * Where a line comes to a distance from a point, as `ray_toi_with_ball` of Parry
 * `b3c3584ce9` (`src/query/ray/ray_ball.rs`) with a ball that is not solid.
 */
function reachDistance(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  distance: number,
): number {
  const reach: number | null = aheadOfDistance(from, toward, centre, distance);
  if (reach === null) {
    const away: IAutoMovieVector3 = subtract(from, centre);
    const pace: number = dot(away, toward);
    throw new Error(
      `the line never lies ${distance} m from that point; it comes no nearer than ${length(
        pace >= 0 ? away : addScaled(away, toward, -pace),
      )} m`,
    );
  }
  return reach;
}

/** The reach of a line to a distance from a point, or `null` if it never comes. */
function aheadOfDistance(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  distance: number,
): number | null {
  if (!(distance > 0 && distance < Infinity))
    throw new Error(`a line cannot end ${distance} m from a point`);
  const away: IAutoMovieVector3 = subtract(from, centre);
  const pace: number = dot(away, toward);
  const [first, last] = quadraticRoots(
    1,
    2 * pace,
    dot(away, away) - distance * distance,
  ).sort((a: number, b: number): number => a - b);
  const reach: number | undefined =
    first !== undefined && first > 0 ? first : (last ?? first);
  return reach !== undefined && reach >= 0 ? reach : null;
}

/** The point where a line first enters or last leaves one solid. */
function meet(
  solid: IModelSolid,
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  stop: "enter" | "exit",
): IFound | null {
  const clip: IModelClip | null = clipModelSolid(
    solid,
    prepareLocalPoint(frame)(from),
    prepareLocalDirection(frame)(toward),
  );
  if (clip === null) return null;
  const { enter, exit }: IModelClip = clip;
  if (stop === "exit")
    return exit.along < -TRANSFORM_TOLERANCE ? null : cross(exit, -exit.along);
  if (exit.along <= TRANSFORM_TOLERANCE) return null;
  if (enter.along < -TRANSFORM_TOLERANCE)
    throw new Error(
      'the line starts inside the part it should enter; end it at "exit" or start it outside',
    );
  return cross(enter, enter.along);

  function cross({ along, normal }: IModelCrossing, reach: number): IFound {
    return {
      point: addScaled(from, toward, along),
      normal: prepareDirection(frame)(normal),
      reach,
    };
  }
}

function project(
  solid: IModelSolid,
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IFound {
  const found: IModelProjection = projectModelSolid(
    solid,
    prepareLocalPoint(frame)(point),
  )!;
  return {
    point: preparePoint(frame)(found.point),
    normal: prepareDirection(frame)(found.normal),
    reach: Math.abs(found.distance),
  };
}

function least(found: readonly (IFound | null)[]): IFound | null {
  let best: IFound | null = null;
  for (const one of found)
    if (one !== null && (best === null || one.reach < best.reach)) best = one;
  return best;
}

/** The frame on a surface, its `+X` along the part's `+Y` or else its `+X`. */
function face(
  part: IModelPlacement,
  { point, normal }: IFound,
): IAutoMovieRigidTransform {
  const { rotation }: IAutoMovieRigidTransform = part.frame;
  const spine: IAutoMovieVector3 = rotateVector(rotation, UP);
  const along: IAutoMovieVector3 =
    1 - Math.abs(dot(spine, normal)) <= TRANSFORM_TOLERANCE
      ? rotateVector(rotation, { x: 1, y: 0, z: 0 })
      : spine;
  const turned: IAutoMovieQuaternion = orientModelAnchor(
    { out: normal, along },
    (): IAutoMovieVector3 => along,
  );
  return { position: point, rotation: turned };
}

function aim(direction: IAutoMovieVector3): IAutoMovieVector3 {
  const unit: IAutoMovieVector3 = normalize(direction);
  if (!(length(unit) > 0))
    throw new Error("a line needs a finite direction of nonzero length");
  return unit;
}
