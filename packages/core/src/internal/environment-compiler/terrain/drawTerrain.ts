import type {
  AutoMovieAcousticMaterial,
  IAutoMovieEnvironmentFinish,
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTessellation,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import type { IGroundFace } from "../../graded-ground/IGroundFace";
import type { IGradedGround } from "../../graded-ground/IGradedGround";
import type { IGroundDrawing } from "../../graded-ground/IGroundDrawing";
import { divideGround } from "../../graded-ground/divideGround";
import { prepareGradedGround } from "../../graded-ground/prepareGradedGround";
import { tessellateGround } from "../../graded-ground/tessellateGround";
import { MODEL_ACOUSTIC } from "../../model-compiler/properties/MODEL_ACOUSTIC";
import { tessellateSurface } from "../../primitive-meshing/tessellateSurface";
import { AutoMovieCoreSpace } from "../../../space/AutoMovieCoreSpace";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentPlacement } from "../IEnvironmentPlacement";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainGround } from "./ITerrainGround";
import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import type { ITerrainPlaced } from "./ITerrainPlaced";
import type { ITerrainPlan } from "./ITerrainPlan";
import type { ITerrainRoute } from "./ITerrainRoute";
import { nestTerrainCuts } from "./nestTerrainCuts";
import { readTerrainCorners } from "./readTerrainCorners";

/**
 * Publish the finished ground: one model for each finish that is drawn, the
 * surfaces that bear people, and the routes along the paths.
 *
 * Every surface states the same exact rule, so contact never reads the drawing.
 * Paths and regions come before the ground that they lie in, because the first of
 * several surfaces of one height is the one that a foot is said to stand on.
 *
 * The names are those of `terrainEnvironmentArchetype` of automovie `aae68a6b2c`
 * (`terrain-grading/terrainEnvironmentArchetype.ts`).
 *
 * @param name The prefix of the published names.
 * @param plan The admitted terrain.
 * @param origin Its world frame.
 * @param ground The finished ground.
 * @param routes Its paths in the world.
 * @param report Takes the finding on a tolerance that takes too many triangles.
 */
export function drawTerrain(
  name: string,
  plan: ITerrainPlan,
  origin: IAutoMovieTransform,
  ground: ITerrainGround,
  routes: readonly ITerrainRoute[],
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentForm | null {
  const { content } = plan;
  const { rule, cuts, regions } = ground;
  const drawing: IGroundDrawing | null = divide();
  if (drawing === null) return null;
  const finished: readonly (ITerrainRoute & {
    readonly finish: IAutoMovieEnvironmentFinish;
  })[] = routes.flatMap((route: ITerrainRoute) =>
    route.source.finish === undefined
      ? []
      : [{ ...route, finish: route.source.finish }],
  );
  const faces: readonly (readonly [
    node: string,
    finish: IAutoMovieEnvironmentFinish,
    pieces: ITerrainArea["pieces"],
  ])[] = [
    ...finished.map(
      ({ source, finish, faces: pieces }) =>
        [
          `paths/${source.id}`,
          finish,
          pieces.map(
            ({ polygon }: ITerrainPathPiece): readonly IAutoMoviePlanarPoint[] =>
              polygon,
          ),
        ] as const,
    ),
    ...regions.map(
      ({ area }: ITerrainPlaced, i: number) =>
        [
          `regions/${plan.regions[i]!.source.id}`,
          plan.regions[i]!.source.finish,
          area.pieces,
        ] as const,
    ),
  ];
  const [, ...meshes]: readonly (IAutoMovieTessellation | null)[] =
    tessellateGround(drawing.ground, drawing.triangles, [
      {
        pieces: cuts.flatMap(({ area }: ITerrainPlaced): IGroundFace["pieces"] =>
          area.pieces.map(readTerrainCorners),
        ),
        drawn: false,
      },
      ...faces.map(
        ([, , pieces]): IGroundFace => ({
          pieces: pieces.map(readTerrainCorners),
          drawn: true,
        }),
      ),
    ]);
  const placements: IEnvironmentPlacement[] = [];
  place("ground", content.finish, meshes[faces.length]!);
  faces.forEach(([node, finish], i: number): void =>
    place(node, finish, meshes[i]!),
  );

  const surfaces: IAutoMovieSurface[] = [];
  for (const { source, finish, faces: pieces } of finished)
    pieces.forEach(({ polygon }: ITerrainPathPiece, i: number): void => {
      state(`paths/${source.id}/${i}`, finish, polygon, [], rule);
    });
  regions.forEach(({ area }: ITerrainPlaced, i: number): void => {
    const { id, finish } = plan.regions[i]!.source;
    state(
      `regions/${id}`,
      finish,
      area.outer,
      [
        ...area.holes,
        ...nestTerrainCuts(area, cuts).map(
          (cut: ITerrainPlaced): readonly IAutoMoviePlanarPoint[] =>
            cut.area.outer,
        ),
      ],
      rule,
    );
  });
  layGround();
  const walkable: string[] = surfaces.map(({ id }): string => id);
  for (const [i, { source }] of plan.waters.entries()) {
    const { area } = cuts[cuts.length - plan.waters.length + i]!;
    const surface: IAutoMovieSurface = state(
      `water/${source.id}`,
      source.finish,
      area.outer,
      area.holes,
      { kind: "constant", value: origin.translation.y + source.height },
    );
    place(`water/${source.id}`, source.finish, tessellateSurface(surface));
  }
  const space: IAutoMovieSpace = { id: name, surfaces, walkable };
  return {
    placements,
    spaces: [space],
    surfaces: surfaces.flatMap(
      (surface: IAutoMovieSurface): IAutoMovieWorldSurface[] =>
        splitSurface(surface, walkable.includes(surface.id)),
    ),
    routes: routes.map(({ source, run }: ITerrainRoute) => ({
      id: `${name}/paths/${source.id}`,
      waypoints: run.points.map(({ x, z }: IAutoMovieVector3) => ({ x, z })),
      allowedFormationWidth: source.width,
    })),
  };

  /** The ground and its triangles, divided once for every area drawn in it. */
  function divide(): IGroundDrawing | null {
    try {
      const ground: IGradedGround = prepareGradedGround(rule);
      return { ground, triangles: divideGround(ground) };
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      report({
        kind: "parameter",
        axis: "tolerance",
        value: content.tolerance,
        reason: error.message,
        fix: "state a greater tolerance, a smaller parcel or a smoother relief",
      });
      return null;
    }
  }

  /** Stands a world mesh in the terrain's own frame, unless it is empty. */
  function place(
    node: string,
    finish: IAutoMovieEnvironmentFinish,
    mesh: IAutoMovieTessellation | null,
  ): void {
    if (mesh === null) return;
    const { x, y, z }: IAutoMovieVector3 = origin.translation;
    const offset: readonly number[] = [x, y, z];
    placements.push({
      node: `${name}/${node}`,
      frame: origin,
      ground: true,
      model: buildEnvironmentSolid(node, node, finish, [
        {
          id: "ground",
          transform: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: mesh.positions.map(
                (value: number, i: number): number => value - offset[i % 3]!,
              ),
              normals: mesh.normals,
              uvs: null,
              indices: mesh.indices,
              skin: null,
            },
          },
        },
      ]),
    });
  }

  /** Adds one surface that bears people by a height rule. */
  function state(
    id: string,
    finish: IAutoMovieEnvironmentFinish,
    outer: readonly IAutoMoviePlanarPoint[],
    holes: readonly (readonly IAutoMoviePlanarPoint[])[],
    height: IAutoMovieHeightRule,
  ): IAutoMovieSurface {
    const acoustic: AutoMovieAcousticMaterial | null =
      finish.material === undefined ? null : MODEL_ACOUSTIC[finish.material];
    const surface: IAutoMovieSurface = {
      id: `${name}/${id}`,
      kind: "floor",
      polygon: lift(outer),
      ...(holes.length === 0 ? {} : { holes: holes.map(lift) }),
      height,
      ...(acoustic === null ? {} : { acoustic }),
    };
    surfaces.push(surface);
    return surface;
  }

  /** States the parcel around the cuts, and each island in them. */
  function layGround(): void {
    const { x, z, width, depth } = rule.extent;
    const parcel: ITerrainArea = {
      outer: [
        { x, y: z },
        { x: x + width, y: z },
        { x: x + width, y: z + depth },
        { x, y: z + depth },
      ],
      holes: [],
      pieces: [],
    };
    const islands: ITerrainArea[] = cuts.flatMap(
      ({ area }: ITerrainPlaced): ITerrainArea[] =>
        area.holes.map(
          (outer: readonly IAutoMoviePlanarPoint[]): ITerrainArea => ({
            outer,
            holes: [],
            pieces: [],
          }),
        ),
    );
    [parcel, ...islands].forEach((land: ITerrainArea, i: number): void => {
      state(
        i === 0 ? "ground" : `ground/islands/${i - 1}`,
        content.finish,
        land.outer,
        nestTerrainCuts(land, cuts).map(
          ({ area }: ITerrainPlaced): readonly IAutoMoviePlanarPoint[] =>
            area.outer,
        ),
        rule,
      );
    });
  }
}

/** World surfaces have one ring, so one with holes goes into convex pieces. */
function splitSurface(
  surface: IAutoMovieSurface,
  walkable: boolean,
): IAutoMovieWorldSurface[] {
  const { id, polygon, holes, height } = surface;
  if (holes === undefined)
    return [{ id, polygon: polygon.map(flatten), height: height!, walkable }];
  return AutoMovieCoreSpace.footprintConvexPieces(
    AutoMovieCoreSpace.surfaceFootprint(surface),
  ).map(
    (piece: IAutoMovieVector3[], i: number): IAutoMovieWorldSurface => ({
      id: i === 0 ? id : `${id}/piece/${i}`,
      polygon: piece.map(flatten),
      height: height!,
      walkable,
    }),
  );
}

function flatten({
  x,
  z,
}: IAutoMovieVector3): IAutoMovieWorldSurface.IPolygonItem {
  return { x, z };
}

function lift(ring: readonly IAutoMoviePlanarPoint[]): IAutoMovieVector3[] {
  return ring.map(
    ({ x, y }: IAutoMoviePlanarPoint): IAutoMovieVector3 => ({ x, y: 0, z: y }),
  );
}
