import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rotation/quaternion";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { addScaled, distance, dot, subtract } from "../vectors/vector3";
import type { IWrapSurroundings } from "./IWrapSurroundings";

const HERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: identity(),
};

/** A bar between two ends, with its body once a part comes near it. */
interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly way: IAutoMovieVector3;
  readonly square: number;
  body: ISurfaceGapBody | null;
}

/** Prepare the distances between bars and the surfaces of the parts under them. */
export function prepareWrapSurroundings(
  bodies: readonly ISurfaceGapBody[],
): IWrapSurroundings {
  const work: ISurfaceGapWorkspace = createSurfaceGapWorkspace([
    ...bodies,
    line({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
  ]);
  const gap: ISurfaceGap = createSurfaceGap();
  const centres: readonly IAutoMovieVector3[] = bodies.map(({ centre }) => ({
    x: centre[0]!,
    y: centre[1]!,
    z: centre[2]!,
  }));
  return {
    ball: ball(),
    meet: (a, b, within, hear) => {
      let bar: IBar = barOf(a(), b());
      for (const [i, body] of bodies.entries()) {
        const { from, to, way, square }: IBar = bar;
        const share: number = square === 0 ? 0 : Math.min(1, Math.max(0, dot(subtract(centres[i]!, from), way) / square));
        if (
          distance(addScaled(from, way, share), centres[i]!) >= body.reach + within
        )
          continue;
        bar.body ??= line(from, to);
        if (!readSurfaceGap(body, HERE, bar.body, HERE, within, work, gap))
          continue;
        hear(gap.distance, { ...gap.normal }, { ...gap.pointB });
        // Only the one who hears of a part moves the ends of the bar.
        const [start, end]: [IAutoMovieVector3, IAutoMovieVector3] = [a(), b()];
        if (start !== from || end !== to) bar = barOf(start, end);
      }
    },
  };

  function barOf(from: IAutoMovieVector3, to: IAutoMovieVector3): IBar {
    const way: IAutoMovieVector3 = subtract(to, from);
    return { from, to, way, square: dot(way, way), body: null };
  }

  function line(a: IAutoMovieVector3, b: IAutoMovieVector3): ISurfaceGapBody {
    return prepareSurfaceGap({
      kind: "points",
      parts: [[a, b]],
      radius: 0,
      disc: null,
    }).value!;
  }

  /** Around the middle of the box of all balls. */
  function ball(): IWrapSurroundings["ball"] {
    if (bodies.length === 0) return null;
    const middle = (axis: "x" | "y" | "z"): number =>
      (Math.min(...bodies.map(({ reach }, i) => centres[i]![axis] - reach)) +
        Math.max(...bodies.map(({ reach }, i) => centres[i]![axis] + reach))) / 2;
    const centre: IAutoMovieVector3 = {
      x: middle("x"),
      y: middle("y"),
      z: middle("z"),
    };
    return {
      centre,
      radius: Math.max(
        ...bodies.map(({ reach }, i) => distance(centre, centres[i]!) + reach),
      ),
    };
  }
}
