import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITouchPull } from "./ITouchPull";

/** The most of a point's way that the pelvis takes back. */
const ANSWER = 0.5;
/** Passes over the demands. Each leaves at most the pelvis's answer to it, a tenth of a micrometre on a metre after all. */
const PASSES = 24;
const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Turn a trunk about the hips by the least amount that meets every demand, on
 * feet that stay where they are.
 *
 * Each demand has a closed solution alone. The arc of a point about the hips
 * meets the sphere round the place. A point that has to lie on its place gets
 * there by hips that sink until the arc runs through it, or that come along
 * where the arc stays below it. Further passes settle the demands with each
 * other and with the pelvis, which moves against the trunk once the mass would
 * leave the feet and sinks where a leg would else be too short.
 *
 * A demand that no turn meets is met as nearly as the arc comes to it. Who asked
 * for it tells by where the point is.
 *
 * @returns The turn, and the way of the hips' middle in the world.
 */
export function solveHipHinge(
  { pivot, trunk, legs, demands }: solveHipHinge.IProps,
): solveHipHinge.ISolution {
  const near: readonly ITouchPull.IDemand[] = demands.filter(
    ({ within }) => within > 0,
  );
  const exact: readonly ITouchPull.IDemand[] = demands.filter(
    ({ within }) => within === 0,
  );
  // The trunk moves its own mass. The pelvis moves all of it but half of what the legs weigh.
  const answer: number = trunk
    ? Math.min(
        trunk.share / (trunk.share + (1 - trunk.share) / 2),
        ANSWER * Math.min(...demands.map(({ from }) => V.distance(from, pivot))) / V.distance(trunk.centre, pivot),
      )
    : 0;
  let rotation: Rotation = Q.identity();
  let shift: Vector = NONE;
  /** How far the hips come along to a place above the arc. */
  let along: Vector = NONE;
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const turned = (point: Vector): Vector => Q.rotateVector(
      rotation,
      V.subtract(point, pivot),
    );
    let sway: Vector = NONE;
    if (trunk) {
      const way: Vector = V.horizontal(
        V.subtract(turned(trunk.centre), V.subtract(trunk.centre, pivot)),
      );
      const mass: number = trunk.share * V.length(way);
      if (mass > trunk.room)
        sway = V.scale(way, -answer * (1 - trunk.room / mass));
    }
    let sink: number = 0;
    for (const { hip, ankle, length } of legs) {
      const at: Vector = V.add(V.add(V.add(pivot, sway), along), turned(hip));
      const flat: number = V.horizontalDistance(at, ankle);
      sink =
        Math.max(sink, at.y - ankle.y - Math.sqrt(Math.max(0, length * length - flat * flat)));
    }

    // Distances that are too long are closed together, so none of them turns the trunk aside.
    const turns: Vector[] = [];
    for (const { from, to, within } of near) {
      const arm: Vector = turned(from);
      const way: Vector = V.subtract(
        to,
        V.add(V.add(pivot, along), { ...sway, y: -sink }),
      );
      const far: number = V.length(way);
      if (V.distance(arm, way) <= within || !(far > 0)) continue;
      const radius: number = V.length(arm);
      const reach: number = Math.min(
        radius,
        (radius * radius + far * far - within * within) / (2 * far),
      );
      const ahead: Vector = V.scale(way, 1 / far);
      const aside: Vector = V.addScaled(arm, ahead, -V.dot(arm, ahead));
      const wide: number = V.length(aside);
      if (wide > 0) turns.push(between(arm,
        V.addScaled(V.scale(ahead, reach), aside, Math.sqrt(Math.max(0, radius * radius - reach * reach)) / wide)));
    }
    if (turns.length)
      rotation = turn(V.scale(turns.reduce(V.add), 1 / turns.length), rotation);

    along = NONE;
    for (const { from, to } of exact) {
      const arm: Vector = turned(from);
      const radius: number = V.length(arm);
      let way: Vector = V.subtract(to, V.add(pivot, { ...sway, y: -sink }));
      const flat: number = V.length(V.horizontal(way));
      const over: number = Math.sqrt(Math.max(0, radius * radius - flat * flat)) -
        way.y;
      if (over > 0) {
        sink += over;
        way = { ...way, y: way.y + over };
      } else if (flat > 0) {
        along =
          V.scale(V.horizontal(way), 1 - Math.sqrt(Math.max(0, radius * radius - way.y * way.y)) / flat);
        way = V.subtract(way, along);
      }
      rotation = turn(between(arm, way), rotation);
    }
    shift = V.add(along, { ...sway, y: -sink });
  }
  return { rotation, shift };
}

/** Companion types of {@link solveHipHinge}. */
export namespace solveHipHinge {
  export interface IProps {
    /** The middle between both hips. All points are in the world. */
    readonly pivot: Vector;
    /** What the body weighs above its legs, null without measured masses. */
    readonly trunk: ITrunk | null;
    readonly legs: readonly { readonly hip: Vector; readonly ankle: Vector; readonly length: number }[];
    /** One or more. */
    readonly demands: readonly ITouchPull.IDemand[];
  }
  export interface ITrunk {
    readonly centre: Vector;
    /** Its share of the whole mass. */
    readonly share: number;
    /** Metres that the whole mass may move over the feet. */
    readonly room: number;
  }
  export interface ISolution {
    readonly rotation: Rotation;
    readonly shift: Vector;
  }
}

/** The least turn that takes one direction to another, as its axis times its radians. */
function between(from: Vector, to: Vector): Vector {
  const axis: Vector = V.cross(from, to);
  const sine: number = V.length(axis);
  return sine > 0
    ? V.scale(axis, Math.atan2(sine, V.dot(from, to)) / sine)
    : NONE;
}

function turn(way: Vector, rotation: Rotation): Rotation {
  return Q.normalize(
    Q.multiply(Q.prepareAxisAngle(way)(V.length(way) / Q.DEG2RAD), rotation),
  );
}
