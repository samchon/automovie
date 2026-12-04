import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsFaceContactTypes,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeConvexCell } from "../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import {
  prepare as quadrupedFootingClipPrepare,
  solid as quadrupedFootingClipSolid,
} from "../internal/quadruped-footing/QuadrupedFootingClip";
import { QuadrupedObstacleShape } from "../internal/quadruped-footing/QuadrupedObstacleShape";
import { prepare as quadrupedRestFloorPrepare } from "../internal/quadruped-footing/QuadrupedRestFloor";

/** Authored world footing evaluated against emitted rigid parts. */
export namespace AutoMovieArchetypeQuadrupedFooting {
  /** One bounded world plane, with slopes specified separately along +X and +Z. */
  export interface IPlane {
    /** Name carried in terrain errors. */
    id: string;
    /** A point on the plane in world metres. */
    origin: IAutoMovieVector3;
    /** Lower-closed, upper-open world X interval, metres. */
    x: Interval;
    /** Lower-closed, upper-open world Z interval, metres. */
    z: Interval;
    /** Metres gained along each corresponding horizontal world axis. */
    slope: IPlaneSlope;
    /** A yielding surface's sinkage under a loaded hoof; firm when absent. */
    yield?: IYield;
  }

  /** The slope object of {@link IPlane}. */
  export type IPlaneSlope = { x: number; z: number };

  /**
   * A yielding surface: sand, mud, bog or snow, and how deep a loaded hoof
   * sinks into it.
   */
  export interface IYield {
    /** The footing's material. */
    material: Material;
    /** How far a loaded hoof's sole sinks below the surface, metres. */
    depth: number;
    /** Where the depth comes from: a citation, or "authored". */
    source: string;
  }

  /** A yielding footing's material. */
  export type Material = "sand" | "mud" | "bog" | "snow";

  /** One physical pole as a capsule spanning world endpoints. */
  export interface IPole {
    /** Name carried in terrain errors. */
    id: string;
    /** Centre of the round start cap in world metres. */
    from: IAutoMovieVector3;
    /** Centre of the round end cap in world metres. */
    to: IAutoMovieVector3;
    /** Radius in metres. */
    radius: number;
  }

  /** Explicit world geometry supplied by the filmed scene. */
  export interface IScene {
    /**
     * Independently placed landing surfaces. The highest surface wins where
     * they overlap.
     */
    planes: readonly IPlane[];
    /** Optional active pole obstacles rendered by the authored scene. */
    poles?: readonly IPole[];
    /**
     * Authored extra swing height in metres, in addition to the selected gait
     * lift.
     */
    swingLift?: number;
  }

  /** One point and upward unit normal in the owner's common frame. */
  export interface ISurface {
    /** Contact-plane point in metres. */
    point: IAutoMovieVector3;
    /** Upward unit normal to that plane. */
    normal: IAutoMovieVector3;
  }

  /**
   * A projected model reference and terminal carrier established at one world
   * landing.
   */
  export interface ILanding extends ISurface {
    /** Named surface that owns the accepted landing. */
    surface: string;
    /**
     * The hoof's neutral orientation along the landing surface, with its route
     * heading.
     */
    rotation: IAutoMovieQuaternion;
    /**
     * How far the loaded sole sinks below the surface, metres; zero on firm
     * footing. The landing point is already that far down.
     */
    depth: number;
  }

  /** An admitted terrain guide used throughout one route. */
  export interface IPlan {
    /**
     * Authored extra swing height in metres, plus the deepest yielding
     * surface's sinkage, so a swinging hoof clears the displaced footing.
     */
    swingLift: number;
    /**
     * The admitted poles, world metres, which a swing lifts over where its hoof
     * crosses them.
     */
    poles: readonly IPole[];
    /** Read the authored surface at the horizontal footprint. */
    landing: (
      point: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ) => ILanding;
    /**
     * Reject a currently emitted body whose solid geometry enters the named
     * terrain.
     */
    verify: Verify;
  }

  /**
   * Snapshot the route's requested terrain and make its two independent
   * queries. A source model enables repeated verification of its own poses,
   * whose parts keep their order and have fixed geometry except for spans.
   */
  export function prepare(
    archetype: string,
    scene: IScene | undefined,
    sliding: boolean,
    source?: ISource,
  ): IPlan | undefined {
    if (scene === undefined) return undefined;
    if (sliding)
      throw refusal(
        "Authored terrain cannot be combined with a level slide stop.",
        scene,
      );
    const { planes, poles = [], swingLift = 0 } = structuredClone(scene);
    if (planes.length === 0 || swingLift < 0)
      throw refusal(
        "The scene needs named support planes and a nonnegative swing lift.",
        scene,
      );
    const names: string[] = [];
    const surfaces: IPrepareSurface[] = planes.map((plane: IPlane) => {
      const { slope, origin, x, z } = plane;
      name(plane.id);
      if (!interval(x) || !interval(z))
        throw refusal("A support plane needs ordered bounds.", plane.id);
      if (
        plane.yield !== undefined &&
        (!["sand", "mud", "bog", "snow"].includes(plane.yield.material) ||
          plane.yield.depth < 0 ||
          plane.yield.source.length <= 0)
      )
        throw refusal(
          "A yielding plane needs a known material, a nonnegative depth and its source.",
          plane.id,
        );
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: -slope.x,
        y: 1,
        z: -slope.z,
      });
      const rotation: IAutoMovieQuaternion = turn(normal, UP);
      const frame: IAutoMovieTransform = {
        rotation,
        translation: AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.scale(origin, -1),
        ),
        scale: AutoMovieArchetypeFrame.UNIT,
      };
      return {
        plane,
        normal,
        frame,
        clearance: quadrupedFootingClipPrepare(plane, frame),
      };
    });
    for (const pole of poles) {
      name(pole.id);
      if (
        AutoMovieEngineVector3.distance(pole.from, pole.to) <= 0 ||
        pole.radius <= 0
      )
        throw refusal(
          "A pole needs two distinct world points and a positive radius.",
          pole.id,
        );
    }
    const deepest: number = Math.max(
      0,
      ...surfaces.map(({ plane }): number => plane.yield?.depth ?? 0),
    );
    return {
      swingLift: swingLift + deepest,
      poles,
      landing,
      verify: source === undefined ? verify : prepareVerify(source),
    };
    function verify(animal: IGeometry, placement: IAutoMovieTransform): void {
      for (const part of animal.parts)
        verifyPart(part, animal.convexCells, placement);
    }

    /*
     * Rig poses preserve part order and geometry. A declared flexible span
     * alone supplies a live cylinder, whose length follows its two anchors.
     */
    function prepareVerify(source: ISource): Verify {
      const flexible: ReadonlySet<string> = new Set(
        source.spans.map((span: ISource["spans"][number]): string => span.id),
      );
      const checks: readonly Verify[] = source.parts.map(
        (part: IAutoMovieModelPart, index: number): Verify => {
          if (flexible.has(part.id))
            return (animal: IGeometry, placement: IAutoMovieTransform): void =>
              verifyPart(animal.parts[index]!, animal.convexCells, placement);
          const cells: AutoMovieArchetypeConvexCell.Table = source.convexCells;
          if (
            part.geometry.type !== "primitive" &&
            cells.get(part.id)?.geometry !== part.geometry
          )
            throw missingSolid(part.id);
          if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane")
            return (animal: IGeometry): void => {
              if (animal.parts[index]!.transform === null) throw missingSolid(part.id);
            };
          const check: SolidCheck = prepareSolid(part, cells);
          return (animal: IGeometry, placement: IAutoMovieTransform): void => {
            const transform: IAutoMovieTransform | null = animal.parts[index]!.transform;
            if (transform === null) throw missingSolid(part.id);
            check(AutoMovieArchetypeFrame.compose(placement, transform));
          };
        },
      );
      return (animal: IGeometry, placement: IAutoMovieTransform): void => {
        for (const check of checks) check(animal, placement);
      };
    }

    function verifyPart(
      part: IAutoMovieModelPart,
      cells: AutoMovieArchetypeConvexCell.Table | undefined,
      placement: IAutoMovieTransform,
    ): void {
      if (
        part.transform === null ||
        (part.geometry.type !== "primitive" && cells?.get(part.id)?.geometry !== part.geometry)
      )
        throw missingSolid(part.id);
      if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane") return;
      prepareSolid(part, cells)(
        AutoMovieArchetypeFrame.compose(placement, part.transform),
      );
    }

    function missingSolid(id: string): AutoMovieArchetypeRefusal {
      return refusal(
        "Footing needs transformed rigid parts with matching solids.",
        id,
      );
    }

    function prepareSolid(
      part: IAutoMovieModelPart,
      cells: AutoMovieArchetypeConvexCell.Table | undefined,
    ): SolidCheck {
      const lowest: ReturnType<typeof quadrupedRestFloorPrepare> =
        quadrupedRestFloorPrepare(part, cells);
      const solid: AutoMovieEnginePhysicsFaceContactTypes.Shape | undefined =
        quadrupedFootingClipSolid(part, cells);
      const patches: readonly IPatch[] = surfaces.map(
        ({ plane, frame, clearance }: IPrepareSurface): IPatch => ({
          plane,
          frame,
          clearance: clearance(solid),
          depth: plane.yield?.depth ?? 0,
        }),
      );
      const distanceAt: ((pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysics.ISegmentDistance) | undefined =
        poles.length === 0
          ? undefined
          : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
              QuadrupedObstacleShape(part, cells),
            );
      return (world: IAutoMovieTransform): void => {
        const [minX, maxX, minZ, maxZ]: number[] = SIDE_FRAMES.map(
          (frame: IAutoMovieTransform): number =>
            lowest(AutoMovieArchetypeFrame.compose(frame, world)),
        );
        const pose: IAutoMovieRigidTransform = {
          position: world.translation,
          rotation: world.rotation,
        };
        const roundoff: number =
            256 * Number.EPSILON *
            Math.max(1, AutoMovieEngineVector3.length(world.translation));
        for (const { plane, frame, clearance, depth } of patches)
            if (
              minX! < plane.x[1] &&
              -maxX! > plane.x[0] &&
              minZ! < plane.z[1] &&
              -maxZ! > plane.z[0] &&
              lowest(AutoMovieArchetypeFrame.compose(frame, world)) < -depth - roundoff &&
              clearance(pose) < -depth - roundoff
            )
              throw refusal(
                `Actual ${part.id} enters named surface ${plane.id}.`,
                plane.id,
              );
        const distance: AutoMovieEnginePhysics.ISegmentDistance | undefined =
            distanceAt?.(pose);
        if (distance !== undefined)
            for (const pole of poles)
              if (distance(pole.from, pole.to) < pole.radius - roundoff)
                throw refusal(
                  `Actual ${part.id} intersects the clearance of ${pole.id}.`,
                  pole.id,
                );
      };
    }
    /*
     * Give each terrain component one stable public diagnostic identity.
     */
    function name(id: string): void {
      if (id.length === 0 || names.includes(id))
        throw refusal("Terrain names must be nonempty and unique.", id);
      names.push(id);
    }

    /*
     * Choose the topmost real patch below the footprint and orient the carried
     * axes.
     */
    function landing(
      point: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): ILanding {
      let result: ILanding | undefined;
      for (const { plane, normal } of surfaces) {
        if (
          point.x < plane.x[0] ||
          point.x >= plane.x[1] ||
          point.z < plane.z[0] ||
          point.z >= plane.z[1]
        )
          continue;
        const y: number =
          plane.origin.y +
          (point.x - plane.origin.x) * plane.slope.x +
          (point.z - plane.origin.z) * plane.slope.z;
        if (result !== undefined && y <= result.point.y + result.depth)
          continue;
        const depth: number = plane.yield?.depth ?? 0;
        result = {
          surface: plane.id,
          depth,
          point: { ...point, y: y - depth },
          normal: { ...normal },
          rotation: AutoMovieEngineQuaternion.multiply(
            turn(AutoMovieEngineQuaternion.rotateVector(rotation, UP), normal),
            rotation,
          ),
        };
      }
      if (result === undefined)
        throw refusal("No authored surface covers this hoof landing.", point);
      return result;
    }

    /*
     * Carry the route's author-facing typed refusal contract.
     */
    function refusal(
      reason: string,
      value: unknown,
    ): AutoMovieArchetypeRefusal {
      return new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: "footing",
        value,
        feasible: null,
        reason,
        fix: "Supply reachable named surfaces and clear the authored obstacles.",
      });
    }
  }

  /** Source or displayed rigid model for footing verification. */
  type IGeometry = Pick<AutoMovieArchetype, "parts"> &
    Partial<Pick<AutoMovieArchetype, "convexCells">>;

  /** Model supplying the fixed part order, solids and flexible line records. */
  type ISource = Pick<AutoMovieArchetype, "parts" | "convexCells" | "spans">;

  /** Read only the displayed solids and their live world placement. */
  type Verify = (animal: IGeometry, placement: IAutoMovieTransform) => void;

  interface IPrepareSurface {
    plane: IPlane;
    normal: IAutoMovieVector3;
    frame: IAutoMovieTransform;
    clearance: ReturnType<typeof quadrupedFootingClipPrepare>;
  }

  interface IPatch {
    plane: IPlane;
    frame: IAutoMovieTransform;
    clearance: (pose: IAutoMovieRigidTransform) => number;
    depth: number;
  }

  type SolidCheck = (world: IAutoMovieTransform) => void;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const SIDE_FRAMES: readonly IAutoMovieTransform[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
].map((rotation: IAutoMovieQuaternion): IAutoMovieTransform => ({
  rotation,
  translation: { x: 0, y: 0, z: 0 },
  scale: AutoMovieArchetypeFrame.UNIT,
}));

/*
 * Admit an explicit half-open world patch interval.
 */
function interval(span: Interval): boolean {
  return span[0] < span[1];
}

/*
 * Turn the admitted unit surface normal to another unit up vector.
 */
function turn(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const magnitude: number = AutoMovieEngineVector3.length(axis);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(magnitude, AutoMovieEngineVector3.dot(from, to)) * 180) /
      Math.PI,
  );
}

type Interval = readonly [number, number];
