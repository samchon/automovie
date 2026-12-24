import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieCompilerModel } from "./AutoMovieCompilerModel";
import { AutoMovieCompilerEnvironment } from "./AutoMovieCompilerEnvironment";
import { AutoMovieCompilerMotion } from "./AutoMovieCompilerMotion";
import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";
import { AutoMovieCompilerFilm } from "./AutoMovieCompilerFilm";
import { decode, digest, encode } from "./internal/content";
import { AutoMovieCompilerModule } from "./internal/session";
import { skinAddress } from "./internal/skin/skinAddress";
import { refresh } from "./internal/bundle/refresh";
import type {
  IAutoMovieCompilerBundle,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerStorage,
} from "./session";

interface IFamilies {
  model?: AutoMovieCompilerModel;
  environment?: AutoMovieCompilerEnvironment;
  motion?: AutoMovieCompilerMotion;
  staging?: AutoMovieCompilerStaging;
  film?: AutoMovieCompilerFilm;
}

/**
 * Compile independent declarations in one host session.
 *
 * Start with an empty module. Each edit copies its inputs and returns whether
 * the module changed. A refusal leaves the previous module and readers usable.
 * Edits after close or a compiler bundle change return a stale finding.
 * Report independent errors in input order at the first failing stage.
 * A missing reference prevents only reads that depend on it.
 *
 * Each family registers its queries on first operation access. Single-use declarations
 * resolve against this module without changing it. Close the session after use.
 */
export class AutoMovieCompiler extends AutoMovieCompilerModule {
  private families: IFamilies = {};

  public constructor(props: AutoMovieCompiler.IProps = {}) {
    super(props);
  }

  /** Address a prepared archive by its input identity and the SDK that produces it. */
  public static skinAddress(identity: string, sdkIdentity: string): string {
    return skinAddress(identity, sdkIdentity);
  }

  /** Compute the canonical SHA-256 digest of plain compiler data, preserving -0 and typed arrays. */
  public static digest(value: unknown): string {
    return digest(value);
  }

  /** Encode plain compiler data into canonical framed binary bytes, preserving -0 and typed arrays. */
  public static encode(value: unknown): Uint8Array {
    return encode(value).bytes.slice();
  }

  /** Decode bytes produced by `AutoMovieCompiler.encode`. */
  public static decode(bytes: Uint8Array): unknown {
    return decode(bytes);
  }

  /** Hydrate a calibrated Human parameter rig from durable compiler storage or rebuild and store it. */
  public static prepareParameterRig(
    request: Omit<AutoMovieHumanModel.IParameterRigRequest, "digest"> & {
      readonly digest?: AutoMovieHumanModel.IParameterRigRequest["digest"];
    },
  ): ReturnType<typeof AutoMovieHumanModel.prepareParameterRig> {
    return AutoMovieHumanModel.prepareParameterRig({
      ...request,
      digest: request.digest ?? digest,
    });
  }

  /** Rebuild on a source change. Reload only if the emitted bytes changed. */
  public static refresh(
    identity: string,
    build: () => Promise<Uint8Array>,
    previous?: IAutoMovieCompilerBundle,
  ): Promise<IAutoMovieResult<IAutoMovieCompilerBundle, IAutoMovieCompilerFinding<"storage">, null>> {
    return refresh(identity, build, previous);
  }

  /** Request static geometry, anatomy and rig data. */
  public get model(): AutoMovieCompilerModel {
    this.families.model ??= new AutoMovieCompilerModel(this);
    return this.families.model;
  }

  /** Resolve placements and their spatial relationships. */
  public get environment(): AutoMovieCompilerEnvironment {
    this.families.environment ??= new AutoMovieCompilerEnvironment(this);
    return this.families.environment;
  }

  /** Compose and sample performances without a camera or edit. */
  public get motion(): AutoMovieCompilerMotion {
    this.families.motion ??= new AutoMovieCompilerMotion(this);
    return this.families.motion;
  }

  /** Compile stagings into the motion that is played. */
  public get staging(): AutoMovieCompilerStaging {
    this.families.staging ??= new AutoMovieCompilerStaging(this);
    return this.families.staging;
  }

  /** Prepare shots, edits and delivery plans. */
  public get film(): AutoMovieCompilerFilm {
    this.families.film ??= new AutoMovieCompilerFilm(this);
    return this.families.film;
  }

  /**
   * Close the session where the scope of its declaration ends.
   *
   * @example
   *   using compiler = new AutoMovieCompiler();
   */
  public [Symbol.dispose](): void {
    this.close();
  }

  /** Return a view of another entry without changing this view. */
  public open(entry: string): this {
    const opened: this = this.openEntry(entry);
    opened.families = {};
    return opened;
  }
}

export declare namespace AutoMovieCompiler {
  /** Omit for ordinary in-memory use. */
  export interface IProps {
    /**
     * Bytes of answers kept between requests. Zero keeps none. Absent, nothing is
     * dropped before the session closes, so state it for a session that lives long.
     *
     * @type uint64
     * @maximum 9007199254740991
     */
    readonly capacity?: number;

    /**
     * Supply the current bundle identity for live reload and persistence.
     *
     * A changed identity invalidates pins and cached bindings. Prepared readers
     * retain their data. Omission fixes one bundle for the session.
     */
    readonly identity?: (entry: string) => IAutoMovieCompilerStorage.IIdentity;

    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: IAutoMovieCompilerExecution.Observe;
  }
}
