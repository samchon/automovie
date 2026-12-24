import type { IAutoMovieEntity } from "../../../entity/IAutoMovieEntity";
import type { IAutoMovieFluidSpraySample } from "../../../fluid/IAutoMovieFluidSpraySample";
import type { IAutoMovieGarmentTopology } from "../../../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMesh } from "../../../model/IAutoMovieMesh";
import type { IAutoMovieModelPart } from "../../../model/IAutoMovieModelPart";
import type { IAutoMovieWind } from "../../../physics/IAutoMovieWind";
import type { IAutoMoviePerformanceReader } from "../../IAutoMoviePerformanceReader";
import type { IAutoMovieMotionEntityPlan } from "../../entity/prop/IAutoMovieMotionEntityPlan";
import type { IAutoMovieMotionHumanSheath } from "../../human/templates/interaction/IAutoMovieMotionHumanSheath";

/**
 * Everything a declared movement shows, read on the film clock.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMoved {
  /**
   * The moving bodies in declared order, those of a named source movement
   * first. Empty for a movement of a surface alone.
   */
  readonly bodies: readonly IAutoMovieMotionMoved.IBody[];

  /** The last fractured body and its pieces, when this movement breaks one. */
  readonly fracture?: {
    /** Prepare the piece meshes with the given material id, or null for the default. */
    layout(material: string | null): IAutoMovieMotionMoved.IFractureLayout;
  };

  /** The displaced ground or water. Absent when the movement moves none. */
  readonly surface?: IAutoMovieMotionMoved.ISurface;

  /** The flying water at a film second. Absent when the movement throws none. */
  readonly spray?: (t: number) => IAutoMovieFluidSpraySample | null;

  /**
   * The driven cloth's latest completed step at a film second. Absent when
   * the movement drives none.
   */
  readonly cloth?: (t: number) => IAutoMovieMotionMoved.ICloth;

  /**
   * The driven cloth with every edge that its cuts make, whose particles `cloth`
   * places. Absent when nothing cuts it, and the declared cut still describes it.
   */
  readonly clothTopology?: IAutoMovieGarmentTopology;

  /**
   * The performance that staged a worked garment, showing it as it was worked and
   * every garment over it resting on it there. Draw and measure the garments of the
   * wearer from it: the staged performance still shows them as they lay before.
   * Absent when the movement works no garment.
   */
  readonly performance?: IAutoMoviePerformanceReader;

  /** The round cord drawn through its guides. Absent for movements without a line or hitch. */
  readonly line?: IAutoMovieMotionMoved.ILine;

  /**
   * The seated prop's frame in its holder, the hips' frame for a seat on the
   * body. Absent unless a prop is mated.
   */
  readonly seat?: IAutoMovieRigidTransform;

  /** The carrier and the blade seated in it. Absent unless one is mated. */
  readonly sheath?: IAutoMovieMotionHumanSheath.IStaging;

  /**
   * The authored wind the movement's sways bend its branches in, so a drawn
   * leaf can turn in the same air. Absent when the movement has no sway.
   */
  readonly wind?: IAutoMovieWind;
}

/** Readers of {@link IAutoMovieMotionMoved}. */
export namespace IAutoMovieMotionMoved {
  /** A snapshot of the broken model in its impact frame. Treat shared parts as immutable. */
  export interface IFractureLayout {
    /** Film second at which the source body splits. */
    readonly impact: number;
    /** Untransformed piece meshes in fracture site order. */
    readonly parts: readonly IAutoMovieModelPart[];
    /** Film second of each stop in parts order, or null without a stop in the take. */
    readonly rests: readonly (number | null)[];
    /**
     * Read a finite film second, holding endpoint poses outside the movement.
     * Before impact the whole body moves. After impact only local parts move.
     * The intact and fully settled intervals each share one parts array.
     * Throws RangeError for a nonfinite second.
     */
    at(filmSecond: number): {
      readonly root: IAutoMovieRigidTransform;
      readonly parts: readonly IAutoMovieModelPart[];
    };
  }

  /** A cord's appearance and centreline on the film clock. */
  export interface ILine {
    /** Scene subject of the cord. */
    readonly id: string;
    /** Cross-section radius in metres. */
    readonly radius: number;
    /** Flat sRGB swatch, defaulting to mid grey. */
    readonly color: string;
    /**
     * Fresh world points in metres from fixed end to free end at a film second.
     * Hold the endpoint poses beyond the performance. Return null for a
     * nonfinite time, a missing live guide or an unreachable span. A hitch
     * depicts pass order and slack without certifying contact or load capacity.
     */
    points(filmSecond: number): readonly IAutoMovieVector3[] | null;
  }

  /** One body's root, joints, cycles and cues. */
  export interface IBody extends Omit<IAutoMovieMotionEntityPlan, "entity"> {
    /** The displayed rig. Absent when the movement declared none. */
    readonly entity?: IAutoMovieEntity;

    /** Skin motion in body coordinates, independent of joint articulation. */
    readonly skin?: (filmSecond: number) => ISkin;

    /**
     * Read a local frame in world metres on the same clock as pose.
     *
     * Hold the end poses outside the movement. Return null for an absent
     * rig or an unknown id in the requested family.
     */
    frame(
      type: "site" | "link" | "effector",
      id: string,
      filmSecond: number,
    ): IAutoMovieRigidTransform | null;

    /** What broke out of a prop. Absent for a whole body. */
    readonly piece?: IPiece;
  }

  /** Local surface displacements on the same clock as the body's pose. */
  export interface ISkin {
    /** Ribcage radial expansion in metres and the fractional nostril widening. */
    readonly breath?: {
      readonly ribcage: string;
      readonly expansion: number;
      readonly nostrils: readonly string[];
      readonly widening: number;
    };
    /** Centres and peak slide distances in metres of currently active twitches. */
    readonly twitches: readonly {
      readonly centre: IAutoMovieVector3;
      readonly slide: number;
      /** Local vector from the touch to the centre. Its length sets the falloff radius. */
      readonly offset: IAutoMovieVector3;
    }[];
  }

  /** One closed piece of a broken prop. */
  export interface IPiece {
    /** Its site's index in the break. */
    readonly site: number;

    /** Its faces in the whole prop's model frame, metres. */
    readonly mesh: IAutoMovieMesh;
  }

  /** A cloth after one completed step. */
  export interface ICloth {
    /** The completed step, counted from the cloth's own first state. */
    readonly step: number;

    /** World particle positions in metres, packed xyz in the cloth's order. */
    readonly positions: readonly number[];
  }

  /** A ground or water surface over world X and Z. */
  export interface ISurface {
    /** Read the whole surface at one film second. */
    readonly at: (t: number) => (x: number, z: number) => ISurfacePoint;
  }

  /** A surface at one world X and Z. */
  export interface ISurfacePoint {
    /** World metres. */
    readonly height: number;

    /** The unit upward normal. */
    readonly normal: IAutoMovieVector3;

    /** World metres per second; zero for ground at rest. */
    readonly velocity: IAutoMovieVector3;
  }
}
