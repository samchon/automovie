import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieNodeChannel,
} from "@automovie/interface";

import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfCamera } from "./IGltfCamera";
import type { IGltfImage } from "./IGltfImage";
import type { IGltfLight } from "./IGltfLight";
import type { IGltfMaterial } from "./IGltfMaterial";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfPrimitive } from "./IGltfPrimitive";
import type { IGltfSampler } from "./IGltfSampler";
import type { IGltfSkin } from "./IGltfSkin";
import type { createGltfNames } from "./createGltfNames";

/** Prepared glTF data in destination order with private, pinned source arrays. */
export interface IGltfAsset {
  /** Gives a new entry of a table its name. */
  readonly name: ReturnType<typeof createGltfNames>;

  /** Attribute, index and image ranges. */
  readonly buffer: IGltfBuffer;

  /** Ordered scene roots. */
  readonly roots: number[];

  /** Local transforms and mesh references. */
  readonly nodes: IGltfNode[];

  /**
   * Properties that a clip may move on a joint's node. Any other node moves in all.
   * A scale on a rigid joint would stretch its descendants, so a stretched joint has
   * a node of its own that only scales.
   */
  readonly movable: Map<number, readonly IAutoMovieNodeChannel["path"][]>;

  /** Primitives grouped by mesh. */
  readonly meshes: IGltfPrimitive[][];

  /** Names in mesh order. */
  readonly meshNames: (string | undefined)[];

  /** One skin per bound mesh instance, each referencing its own joint nodes. */
  readonly skins: IGltfSkin[];
  /** Named animations targeting the shared node and mesh hierarchy. */
  readonly animations: IGltfAnimation[];

  /** Materials indexed by primitive. */
  readonly materials: IGltfMaterial[];

  /** Image payloads indexed by texture. */
  readonly images: IGltfImage[];

  /** Image and sampler pairs independent of UV mapping. One without an image is unread. */
  readonly textures: { source?: number; sampler: number }[];

  /** Unique wrap and filtering combinations. */
  readonly samplers: IGltfSampler[];

  /** Extensions needed to consume the exported appearance. */
  readonly required: Set<string>;

  /** Selected staged camera in source identity space. */
  activeCamera?: string;

  /** Validated nontrivial display crop shared by the active camera and shot. */
  crop?: IAutoMovieDeliveryCrop;

  /** Address of each staged camera's node. */
  readonly cameraNodes: Map<string, string>;

  /** Cameras in source order. */
  readonly cameras: IGltfCamera[];

  /** Punctual lights in source order. */
  readonly lights: IGltfLight[];
}
