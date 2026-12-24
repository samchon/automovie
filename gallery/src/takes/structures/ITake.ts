import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBodyMeasure,
  IAutoMovieError,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidSurface,
  IAutoMovieHumanBindBone,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * A computed composition holds every figure's rest bones,
 * the placements of every figure and prop at a fixed rate, and the placed
 * actions. The page can draw it without loading the motion or Human code.
 */
export interface ITake {
  /** The film's length, seconds. */
  duration: number;

  /**
   * The placements, `SceneTrack`'s layout: the figures in `figures` order,
   * then the props in `props` order, each group in its `track.orders` entry.
   * A prop group starts with its world frame and may include model-local
   * transforms of its articulated rigid parts.
   */
  track: SceneTrack.ITrack;

  /**
   * The matrix, column-major, that puts a figure's own frame in the world the
   * views draw, as `@automovie/human` states it.
   */
  reflection: number[];

  /** The figures, in the composition's order. */
  figures: ITake.IFigure[];

  /** What every figure's face shows on the same frame grid, in the figures' order. */
  faces?: readonly ITake.IFace[];

  /** The subject ids of the props, in the track's order after the figures. */
  props: string[];

  /** Dynamic stock water surfaces in world space, on the same frame grid. */
  water?: ITake.IWater[];

  /** World-space cloth projection on each recorded frame, when the scene has one. */
  cloth?: ITake.ICloth;

  /** Native human-performed textiles on the same frame grid. */
  textiles?: ITake.ITextile[];

  /** Prepared replacements and drawable refused fracture data. */
  fractures?: ITake.IFracture[];

  /** Each performer's placed actions and their named instants on the film clock. */
  timeline: IPlaygroundTimeline;

  /**
   * What the take does not show as its composition declares it, retained
   * through playback and baking. Absent when it plays as declared.
   */
  errors?: readonly IAutoMovieError[];

  /** Non-blocking findings retained through playback and baking. */
  warnings?: readonly IAutoMovieError[];
}
export namespace ITake {
  /** A still basin or moving wave with optional spray sampled in film order. */
  export interface IWater {
    subject: string;
    topology: IMeshTopology;
    surfaces: (Omit<IAutoMovieFluidSurface, "mesh"> & IFramedMesh)[];
    spray?: (IAutoMovieFluidSpraySample | null)[];
  }

  /** Topology shared by every sample of one surface. */
  export type IMeshTopology = Pick<IAutoMovieMesh, "indices" | "uvs">;

  /** The moving vertex attributes of a fixed-topology surface. */
  export type IMeshSample = Pick<IAutoMovieMesh, "positions" | "normals">;

  /** One cloth panel and its deformations in film order. */
  export interface ICloth {
    subject: string;
    topology: IMeshTopology & Pick<IAutoMovieMesh, "physicalVertices">;
    material?: IAutoMovieRenderSoftPropFrame["material"];
    status: IAutoMovieRenderSoftPropFrame["status"];
    frames: (Omit<IAutoMovieSoftBodySurface, "mesh"> & IFramedMesh)[];
  }

  /** One soft object drawn in place of rigid model parts. */
  export interface ITextile extends ICloth {
    /** Every rigid part this surface is drawn in place of. */
    replaces: readonly IReplacedPart[];
    shape?: IAutoMovieRenderSoftPropFrame["shape"];
  }

  /** One part of a placed model that a simulated surface stands for. */
  export interface IReplacedPart {
    /** The model's subject. */
    subject: string;

    /** The part's id. */
    part: string;
  }

  /** The visible pieces from a planned breakaway or its available preview. */
  export type IFracture = IFractureImpact | IFracturePreview | IFracturePartitionPreview;

  /** The authored breakaway begins at its admitted common impact. */
  export interface IFractureImpact extends IFractureParts {
    impact: number;
  }

  /** A drawable physical drop where the authored common impact was refused. */
  export interface IFracturePreview extends IFractureParts {
    from: number;
  }

  /** Closed pieces shown at the captured placement as a static inspection. */
  export interface IFracturePartitionPreview extends IFractureParts {
    /** A partition was partially built without a replacement plan. */
    partition: true;
  }

  interface IFractureParts {
    subject: string;
    parts: IAutoMovieModelPart[];
  }

  /** One figure of a take. */
  export interface IFigure {
    /** Parts at rest on a support, held in place by articulated playback between stored frames. */
    plants?: SceneTrack.IFigure["plants"];
    /** The performer's subject id. */
    subject: string;

    /** Its body, as the composition gives it. */
    body: IPlaygroundComposition.Body;

    /**
     * The body's rest bones, which the polygon man is built from, each with the
     * joint of the played rig that turns it.
     */
    bones: (IAutoMovieHumanBindBone & SceneTrack.IJoint)[];

    /** Whether its placements are stored with X and Z exchanged. */
    reflected: SceneTrack.IFigure["reflected"];

    /**
     * The body's measure, which each costume piece fitted to this figure is
     * built to (`IPlaygroundComposition.IWornFitted`); present only when the
     * composition fits one to it.
     */
    measure?: IAutoMovieBodyMeasure;
  }

  /** One figure's face through the film. */
  export interface IFace {
    /** The performer's subject id. */
    subject: string;

    /** The face at each recorded frame. */
    frames: readonly IFaceFrame[];
  }

  /**
   * The channels that leave rest at one frame, with every preset and viseme
   * resolved. A value is the weight in units of `TakeFace.SCALE`.
   */
  export type IFaceFrame = Readonly<
    Partial<Record<AutoMovieFacialControlChannel, number>>
  >;

  interface IFramedMesh {
    mesh: IMeshSample;
  }
}
