import { createEnvironmentProp } from "../internal/primitives/createEnvironmentProp";
import type {
  IAutoMoviePartSlot,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentTerrain,
} from "@automovie/interface";

import { declareEnvironmentPassage } from "../internal/primitives/declareEnvironmentPassage";
import { declareEnvironmentModel } from "../internal/primitives/declareEnvironmentModel";
import { declareTreeSpecies } from "../internal/primitives/declareTreeSpecies";
import { declareEnvironmentTerrain } from "../internal/primitives/declareEnvironmentTerrain";

import { declareFinish } from "../internal/primitives/declareFinish";
import { declareDemand } from "../internal/primitives/declareDemand";

/** Ground, planting, connections and objects in a layout. */
export namespace AutoMovieEnvironmentFeature {
  /** Combine the caller’s slot requirements with the demands of this feature. */
  export function demand(props: {
    model: IAutoMovieEnvironmentModelSource;
    demand: IAutoMoviePartSlot.IDemand;
  }): IAutoMovieEnvironmentModelSource {
    return declareDemand(props);
  }

  /** State the material of a face whose colour is given separately. */
  export function finish(props: {
    color: string;
    stated?: Omit<IAutoMovieEnvironmentFinish, "color">;
  }): IAutoMovieEnvironmentFinish {
    return declareFinish(props);
  }

  /** Install a model and retain its support and clearance requirements. */
  export function prop(
    props: Parameters<typeof createEnvironmentProp>[0],
  ): IAutoMovieEnvironmentObject {
    return createEnvironmentProp(props);
  }

  /** A tree, or any other plant with one stem, of the caller as one species of a planting. */
  export interface ITreeSpecies
    extends Readonly<Pick<IAutoMovieEnvironmentSpecies, "id" | "trunk" | "footing" | "weight" | "scale">> {
    /**
     * The tree every plant of the species is an instance of. A part stands by its port
     * `base` at the foot of the stem.
     */
    readonly model: IAutoMovieEnvironmentModelSource;

    /**
     * The sizes in which the kind grows. Each tree then turns by its own angle and stands
     * at a height and trunk of its own within them, as far as the planting's `variation`
     * admits. Absent, every one stands as the model does.
     */
    readonly varied?: ITreeSizes;
  }

  /** The sizes in which a kind of tree grows, metres. */
  export type ITreeSizes = Readonly<
    Required<Pick<IAutoMovieEnvironmentSpecies, "stature" | "heights" | "trunks">>
  >;

  /** A generated opening anchor carrying clear section frames. */
  export interface IPassageOpeningEndpoint {
    /** Selects an opening endpoint; optional, since `opening` alone implies it. */
    readonly type?: "opening";
    /** Scoped opening anchor carrying generated clear section frames. */
    readonly opening: IAutoMovieEnvironmentPassage["from"];
    /** Not admitted: the opening places the endpoint. */
    readonly anchor?: never;
  }

  /** A tagged plain scenic anchor, the same mode as a bare anchor path. */
  export interface IPassageAnchorEndpoint {
    /** Selects a plain anchor endpoint. */
    readonly type: "anchor";
    /** Scoped anchor path the passage lands on. */
    readonly anchor: IAutoMovieEnvironmentPassage["from"];
    /** Not admitted: the anchor places the endpoint. */
    readonly opening?: never;
  }

  /** A plain scenic anchor or a generated opening with a clear section. */
  export type IPassageEndpoint =
    | IAutoMovieEnvironmentPassage["from"]
    | IPassageAnchorEndpoint
    | IPassageOpeningEndpoint;

  /** A walkable span between two scoped world anchors, over any further ones. */
  export interface IPassageProps
    extends Readonly<Pick<IAutoMovieEnvironmentPassage, "form" | "over" | "direction" | "support">> {
    /** First world anchor, in centreline position at its landing surface. */
    readonly from: IPassageEndpoint;
    /** Second world anchor, in centreline position at its landing surface. */
    readonly to: IPassageEndpoint;
    /** Full clear deck width, in metres. */
    readonly width: number;
    /** Required headroom in metres at a fitted opening, when stated. */
    readonly clearHeight?: number;
    /** SRGB finish swatch. */
    readonly color: string;
    /**
     * What else the span looks like and is made of. Without a material it is dull
     * and no metal where this states nothing.
     */
    readonly finish?: Omit<IAutoMovieEnvironmentFinish, "color">;
  }

  /**
   * Span named landing frames with a bridge, ramp or flight of stairs.
   *
   * The landing locations give the route direction and run. Adjacent flights
   * can join a shared intermediate landing, and a bridge can connect distinct
   * buildings. A constant or planar support patch per slab or step uses the
   * same upper face as its visible geometry.
   *
   * A fitted opening requires a normal approach to its clear section.
   *
   * @param props Named endpoints and the connector's physical dimensions.
   * @returns The passage declaration for geometry, support and a route. When it
   *   cannot connect the endpoints, placement reports anchor, landing,
   *   alignment or flight dimension findings.
   */
  export function passage(props: IPassageProps): IAutoMovieEnvironmentPassage {
    return declareEnvironmentPassage(props);
  }

  /**
   * Declare a supplied model as an environment object.
   *
   * @param input Model and optional locally authored anchors, support and prop
   *   facts.
   * @returns The object with its local rigid anchors.
   */
  export function model(
    input: Omit<IAutoMovieEnvironmentObject, "type">,
  ): ReturnType<typeof declareEnvironmentModel> {
    return declareEnvironmentModel(input);
  }

  /**
   * Declare a world-aligned terrain with named placement and route frames.
   *
   * The declaration origin is its southwest plan corner. Resolve building
   * elevations independently before placing pads or paths at those building
   * frames. The returned support surfaces and world pieces use the same heights
   * and area. Material regions replace the parent patch within their footprints.
   * An open pad excludes ground in both outputs, and still water uses its own
   * nonwalkable patch. A planting takes any plant model, and {@link tree} states
   * one with a stem.
   *
   * The declaration publishes the frames `paths/<path>/start`,
   * `paths/<path>/end`, `pads/<pad>` and `amenities/<point>`, the surfaces
   * `ground`, `paths/<id>` and `water/<id>`, and each planting's set under its
   * own identifier.
   *
   * @param input Extent, relief and features in terrain-local metres.
   * @returns The terrain declaration.
   */
  export function terrain(
    input: Omit<IAutoMovieEnvironmentTerrain, "type">,
  ): IAutoMovieEnvironmentTerrain {
    return declareEnvironmentTerrain(input);
  }

  /**
   * State a tree of the caller as a species of a terrain's planting.
   *
   * @param input The tree, its trunk, its share and the sizes in which it grows.
   * @returns The species.
   */
  export function tree(input: ITreeSpecies): IAutoMovieEnvironmentSpecies {
    return declareTreeSpecies(input);
  }
}
