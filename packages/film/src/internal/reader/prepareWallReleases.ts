import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryPlanarArea,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare the timed releasable wall pieces of an environment once per shot.
 *
 * The compiled environment supplies each accepted piece, the frame, outline and
 * thickness of its wall, and the solid of the piece. Only walls with an accepted
 * piece are evaluated.
 */
export function prepareWallReleases(
  props: prepareWallReleases.IProps,
): prepareWallReleases.IHandle | null {
  const { environment, source, onWallCompiled } = props;
  const walls: Map<string, prepareWallReleases.IWall> = new Map();
  const faults: string[] = [];

  /** Keep the usable value of an answer and tell its errors. */
  const take = <T>(answer: prepareWallReleases.IAnswer<T>): T | null => {
    if (!answer.success)
      for (const { segments, reason } of answer.errors)
        faults.push(segments.length ? `${segments.join("/")}: ${reason}` : reason);
    return answer.value;
  };
  const finish = (): prepareWallReleases.IHandle | null =>
    walls.size === 0 && faults.length === 0
      ? null
      : {
          walls,
          faults,
          atInstant: (wallId, second, replacements) =>
            walls.get(wallId)?.atInstant(second, replacements) ?? null,
        };

  const compiled = take(environment.compile(source));
  if (compiled === null) return finish();

  const pieces: Map<string, IPiece[]> = new Map();
  for (const { id, path, bounds, release } of compiled.placements) {
    if (release === undefined || !("boundary" in release)) continue;
    const key: string = JSON.stringify([release.layer, release.boundary]);
    const row: IPiece[] = pieces.get(key) ?? [];
    row.push({ id, releaseId: path[path.length - 1]!, bounds, release });
    pieces.set(key, row);
  }
  if (pieces.size === 0) return finish();

  const layers = take(environment.spaceLayers(compiled));
  const collisions = take(environment.collisionWorld(compiled));
  if (layers === null || collisions === null) return finish();

  const solids: Map<string, IAutoMovieEnvironmentCollisionShape[]> = new Map();
  for (const row of pieces.values()) for (const { id } of row) solids.set(id, []);
  for (const shape of collisions.anchored) solids.get(shape.entryId)?.push(shape);
  for (const layer of layers)
    for (const { id: boundary, face } of layer.boundaries) {
      const row: IPiece[] | undefined = pieces.get(JSON.stringify([layer.id, boundary]));
      if (row === undefined || face === undefined) continue;
      const first: string = row[0]!.id;
      const wallId: string = first.slice(0, first.lastIndexOf("/releases/"));
      const evaluated: prepareWallReleases.IWall =
        AutoMovieGeometryEnvironment.evaluateWallRelease({
          wallId,
          wallFrame: { position: face.origin, rotation: face.rotation },
          wallOutline: face.outline,
          wallThickness: face.thickness,
          // The compiled pieces have been judged against the openings of their wall.
          openings: [],
          releases: row.map(({ id, releaseId, release: { outline, massKg } }) => {
            // Every convex part runs through the whole thickness, so the first measures it.
            const thickness: number = thicknessOf(solids.get(id)![0]!, face.rotation);
            const area: number = Math.abs(AutoMovieGeometryPlanarArea.measure(outline));
            return {
              id: releaseId,
              outline: [...outline],
              thickness,
              ...(massKg === null ? {} : { densityKgPerM3: massKg / (area * thickness) }),
            };
          }),
          ...(onWallCompiled === undefined ? {} : { onWallCompiled }),
        });
      for (const fault of evaluated.faults) faults.push(fault.message);
      walls.set(wallId, installed(evaluated, row, solids));
    }
  return finish();
}

/** An accepted piece of a wall in the compiled environment. */
interface IPiece {
  readonly id: string;
  readonly releaseId: string;
  readonly bounds: IAutoMovieWorldBounds | null;
  readonly release: IAutoMovieEnvironment.IWallRelease;
}

/**
 * Give an evaluated wall the solids and bounds of its compiled pieces, which also
 * have the cut where the wall meets another.
 */
function installed(
  wall: prepareWallReleases.IWall,
  row: readonly IPiece[],
  solids: ReadonlyMap<string, readonly IAutoMovieEnvironmentCollisionShape[]>,
): prepareWallReleases.IWall {
  const compiled: Map<string, IPiece> = new Map(row.map((piece) => [piece.id, piece]));
  return {
    ...wall,
    pieces: wall.pieces.map((piece) => ({
      ...piece,
      bounds: compiled.get(piece.id)?.bounds ?? piece.bounds,
    })),
    atInstant: (second, replacements) => {
      const state = wall.atInstant(second, replacements);
      const resting: Set<string> = new Set(state.activePieceIds);
      return {
        ...state,
        // The parts of a piece at rest follow each other, and the first one stands for all of them.
        pieceObstacles: state.pieceObstacles.flatMap((shape, i, all) => {
          if (!resting.has(shape.entryId)) return [shape];
          return shape.entryId === all[i - 1]?.entryId ? [] : solids.get(shape.entryId)!;
        }),
      };
    },
  };
}

/** Measure a compiled piece along the normal of its wall, in metres. */
function thicknessOf(
  { id, frame, geometry }: IAutoMovieEnvironmentCollisionShape,
  rotation: IAutoMovieQuaternion,
): number {
  // The environment builds a wall piece from boxes and hulls, never from ground.
  if (geometry.kind === "ground") return 0;
  // A solid at the origin keeps the rounding of a distant position out of the difference.
  const placed = {
    id,
    material: id,
    transform: { position: ORIGIN, rotation: frame.rotation },
  };
  const shape: IAutoMoviePhysicalShape =
    geometry.kind === "hull"
      ? { ...geometry, ...placed, points: [...geometry.points] }
      : { ...geometry, ...placed };
  const [low, high] = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(shape)(
    { position: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }),
  );
  return high - low;
}

export namespace prepareWallReleases {
  /** An environment and the questions that read it. */
  export interface IProps {
    readonly environment: Pick<
      IAutoMovieCompilerEnvironment,
      "compile" | "spaceLayers" | "collisionWorld"
    >;

    /** The environment to read, by id, selection or declaration. */
    readonly source: Parameters<IAutoMovieCompilerEnvironment["compile"]>[0];

    /** Told the id of each wall that is evaluated. */
    readonly onWallCompiled?: (wallId: string) => void;
  }

  /** One evaluated wall with its accepted pieces. */
  export type IWall = ReturnType<
    typeof AutoMovieGeometryEnvironment.evaluateWallRelease
  >;

  /** What is read of an answer of the environment. */
  export type IAnswer<T> =
    | { readonly success: true; readonly value: T }
    | {
        readonly success: false;
        readonly value: T | null;
        readonly errors: readonly {
          readonly segments: readonly (string | number)[];
          readonly reason: string;
        }[];
      };

  export interface IHandle {
    /** Walls with an accepted piece, by qualified id `<building>/<level>/walls/<index>`. */
    readonly walls: ReadonlyMap<string, IWall>;

    /** Every error of the layout, also of a refused piece. */
    readonly faults: readonly string[];

    /** The state of one wall at a second, or null for a wall without an accepted piece. */
    readonly atInstant: (
      wallId: string,
      second: number,
      replacements: ReadonlyMap<
        string,
        {
          readonly from: number;
          readonly bodyShape: IAutoMovieEnvironmentCollisionShape;
        }
      >,
    ) => ReturnType<IWall["atInstant"]> | null;
  }
}
