import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { ICoverSide } from "./ICoverSide";
import type { ICoverSurface } from "./ICoverSurface";
import { ballAround } from "./ballAround";
import { layDiscSide } from "./layDiscSide";
import { layFlatSide } from "./layFlatSide";
import { layRoundSide } from "./layRoundSide";
import { placeInLink } from "./placeInLink";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Lay out the sides of a surface that can bear another one.
 *
 * What lies on them is a body of a radius around points, so each side is where these
 * points are when the body touches. A flat side is moved outward by the radius. On a round
 * side the body can touch from outside, or lie within or around the other one.
 *
 * @param frame The place of the site in its link.
 * @param solids The solids of that link.
 * @param thick Radius of what lies on it, metres.
 * @returns The sides, or what cannot bear anything, as the end of a sentence.
 */
export function layCoverSurface(
  surface: IAutoMovieRigSurface,
  frame: IAutoMovieRigidTransform,
  solids: readonly IAutoMovieRigSolid[],
  thick: number,
): ICoverSurface | string {
  const { add, addScaled, cross, dot, normalize, subtract } = AutoMovieGeometryVector3;
  if (surface.type === "point") return "is a point";
  if (surface.type === "line") {
    const points: readonly IAutoMovieVector3[] = surface.points.map((point) =>
      placeInLink(frame, point),
    );
    return {
      sides: layRound(points, surface.closed, false, surface.radius),
      ball: ballAround(points, surface.radius + thick),
    };
  }
  if (surface.type === "patch") {
    const [across, up, along] = axesOf(frame);
    const origin: IAutoMovieVector3 = addScaled(frame.position, up, thick);
    return {
      sides: [
        layFlatSide(
          origin,
          across,
          along,
          surface.outline.map(({ x, z }) => [x, z] as const),
        ),
      ],
      ball: ballAround(
        surface.outline.map(({ x, z }) => placeInLink(frame, { x, y: 0, z })),
        thick,
      ),
    };
  }
  const solid: IAutoMovieRigSolid = solids.find(
    ({ id }) => id === surface.solid,
  )!;
  if (solid.kind === "mesh" || solid.kind === "terrain")
    return `is the ${solid.kind} "${solid.id}", of which no face has a name`;
  const { position } = solid.transform;
  const axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = axesOf(
    solid.transform,
  );
  if (solid.kind === "sphere")
    return { sides: layRound([position], false, true, solid.radius), ball: { centre: position, radius: solid.radius + thick } };
  if (solid.kind === "box") {
    const half: readonly number[] = [
      solid.halfExtents.x,
      solid.halfExtents.y,
      solid.halfExtents.z,
    ];
    return {
      sides: [0, 1, 2].flatMap((axis) =>
        [1, -1].map((sense): ICoverSide => {
          const [first, second]: readonly [number, number] = [
            (axis + 1) % 3,
            (axis + 2) % 3,
          ];
          const [wide, deep]: readonly [number, number] = [
            half[first]!,
            half[second]!,
          ];
          return layFlatSide(
            addScaled(position, axes[axis]!, sense * (half[axis]! + thick)),
            axes[first]!,
            axes[second]!,
            [
              [-wide, -deep],
              [wide, -deep],
              [wide, deep],
              [-wide, deep],
            ],
          );
        }),
      ),
      ball: { centre: position, radius: lengthOf(half) + thick },
    };
  }
  if (solid.kind === "hull")
    return {
      sides: AutoMovieGeometryConvexHullOperations.readPhysicalShapeHull(solid).faces.map((
        { normal, loop },
      ) => {
        const across: IAutoMovieVector3 = normalize(subtract(loop[1]!, loop[0]!));
        const along: IAutoMovieVector3 = cross(normal, across);
        const turned = (direction: IAutoMovieVector3): IAutoMovieVector3 => placeInLink({ position: ORIGIN, rotation: solid.transform.rotation }, direction);
        return layFlatSide(add(placeInLink(solid.transform, loop[0]!), turned(AutoMovieGeometryVector3.scale(normal, thick))), turned(across), turned(along), loop.map((
          corner,
        ) => {
          const way: IAutoMovieVector3 = subtract(corner, loop[0]!);
          return [dot(way, across), dot(way, along)] as const;
        }));
      }),
      ball: ballAround(solid.points.map((point) => placeInLink(solid.transform, point)), thick),
    };
  const { radius, halfLength } = solid;
  const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    addScaled(position, axes[1], -halfLength),
    addScaled(position, axes[1], halfLength),
  ];
  if (solid.kind === "capsule")
    return { sides: layRound(halfLength === 0 ? [position] : ends, false, true, radius), ball: ballAround(ends, radius + thick) };
  return {
    sides: [
      ...layRound(ends, false, false, radius),
      ...ends.map((end, index) => layDiscSide(addScaled(end, axes[1], (index === 0 ? -1 : 1) * thick), axes[1], radius)),
    ],
    ball: {
      centre: position,
      radius: AutoMovieGeometryMath.hypot(radius, halfLength) + thick,
    },
  };

  function layRound(
    line: readonly IAutoMovieVector3[],
    closed: boolean,
    capped: boolean,
    round: number,
  ): readonly ICoverSide[] {
    return (thick === 0 ? [round] : [round + thick, Math.abs(round - thick)]).map(
      (reach) => layRoundSide(line, closed, capped, reach),
    );
  }

  function axesOf(
    { rotation }: IAutoMovieRigidTransform,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
    const turn: IAutoMovieRigidTransform = { position: ORIGIN, rotation };
    return [
      placeInLink(turn, { x: 1, y: 0, z: 0 }),
      placeInLink(turn, { x: 0, y: 1, z: 0 }),
      placeInLink(turn, { x: 0, y: 0, z: 1 }),
    ];
  }
}
