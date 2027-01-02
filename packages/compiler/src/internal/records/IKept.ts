import type { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

/** What is known of a value that was answered and is therefore never changed. */
export interface IKept {
  /** Session-local monotonic handle id for O(1) identity tracking. */
  readonly id: number;

  /**
   * Optional session-local structural hash inherited when this value was hashed
   * before entering `store.kept`, keeping O(1) identity hits consistent across both calls.
   */
  readonly localHash?: string;

  /** Digest that stands for it in another value, made when it is first asked for. Null: it is written in full. */
  readonly digest: string | null;

  /** The bytes by which it is written in full in another value, made with the digest. Undefined where the digest stands. */
  readonly bytes: Uint8Array | undefined;

  /** The parts that these bytes name, and the objects around them. */
  readonly named: readonly AutoMovieGeometryPlainContentOperations.IPart[];

  /** Cached `content:<sha256>` version string for O(1) repeat keying of both small and large kept values. */
  readonly version: string;

  /** Cached full canonical `sha256:...` content digest matching `Plain.digestPlainContent(value)`. */
  readonly contentDigest: string;

  /** Cached full canonical encoded byte length matching `Plain.encodePlainContent(value).bytes.length`. */
  readonly encodedSize: number;

  /** The value itself, its direct storage and the roots of any kept children. */
  readonly owners: ReadonlyMap<object, number>;

  /** Storage allocated only on demand. Release never asks for a digest. */
  metadataBytes?: number;
  encoding?: ArrayBufferLike;
  /** Full encoding kept between a size request and the first digest request. */
  pendingContent?: Uint8Array;
  /** Already prepared for use as an input. Reading this never initiates encoding. */
  prepared?: Pick<IKept, "digest" | "bytes" | "named">;

  /** Descendants indexed by this answer, absent until its first use in a larger input. */
  parts?: ReadonlySet<object>;

  /**
   * Cached mutable-leading spine once frozen (`null` when pure immutable with no buffers or maps,
   * `undefined` before first freezing). Avoids re-walking kept values across nested frozen records.
   */
  spine?: ReadonlySet<object> | null;
}
