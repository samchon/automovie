/**
 * Versioned identity of the installed capture runtime and observed graphics
 * path. System browser channels remain explicitly unsealed; package or
 * configured executables carry content identity.
 */
export interface IAutoMovieCaptureRuntimeIdentity {
  /** Capture identity schema and semantics. */
  protocolVersion: "automovie.capture-runtime.v2";

  /** Exact Playwright package that selected and launched the browser. */
  playwright: IAutoMovieCaptureRuntimeIdentity.IPlaywright;

  /**
   * Content identity of every installed package and browser support byte that
   * can participate in the captured frame.
   */
  runtimeClosure: IAutoMovieCaptureRuntimeIdentity.IRuntimeClosure;

  /** Exact browser executable provenance. */
  browser: IAutoMovieCaptureRuntimeIdentity.IBrowser;

  /** Host operating-system boundary. */
  platform: IAutoMovieCaptureRuntimeIdentity.IPlatform;

  /** Browser launch and raster mode. */
  mode: IAutoMovieCaptureRuntimeIdentity.IMode;

  /** Requested and actual WebGL identity. */
  graphics: IAutoMovieCaptureRuntimeIdentity.IGraphics;
}

/** Named shapes of `IAutoMovieCaptureRuntimeIdentity`. */
export namespace IAutoMovieCaptureRuntimeIdentity {
  /** The `playwright` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IPlaywright {
    /** Package name. */
    package: "playwright";

    /** Installed package version. */
    version: string;
  }

  /** The `packages` of `runtimeClosure` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IRuntimeClosurePackage {
    /** Installed package name. */
    package: string;

    /** Installed package version. */
    version: string;

    /** Digest of every captured package file path and byte digest. */
    contentDigest: string;

    /** Number of captured package files. */
    files: number;

    /** Total captured package bytes. */
    bytes: number;
  }

  /**
   * The `status: "content-sealed"` variant of `browserSupport` of
   * `runtimeClosure` of `IAutoMovieCaptureRuntimeIdentity`.
   */
  export interface IRuntimeClosureBrowserSupportContentSealed {
    /** A physical support tree was sealed. */
    status: "content-sealed";

    /** How the browser executable was selected. */
    source: "package-owned" | "configured-executable";

    /** Digest of every support-file path and byte digest. */
    contentDigest: string;

    /** Number of captured support files. */
    files: number;

    /** Total captured support bytes. */
    bytes: number;
  }

  /**
   * The `status: "system-channel-unsealed"` variant of `browserSupport` of
   * `runtimeClosure` of `IAutoMovieCaptureRuntimeIdentity`.
   */
  export interface IRuntimeClosureBrowserSupportSystemChannelUnsealed {
    /** A system channel remains compatible but is not content sealed. */
    status: "system-channel-unsealed";

    /** Explicit compatibility boundary. */
    source: "system-channel";
  }

  /** The `browser` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IBrowser {
    /** Browser product family. */
    product: "chromium" | "chrome" | "msedge";

    /** Runtime-reported browser version. */
    version: string;

    /** Playwright browser revision, unavailable for a system channel. */
    revision: string | null;

    /** How the executable was selected. */
    source: "package-owned" | "system-channel" | "configured-executable";

    /** SHA-256 of the executable, unavailable only for a system channel. */
    executableDigest: string | null;
  }

  /** The `platform` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IPlatform {
    /** Node platform name. */
    os: string;

    /** Node architecture name. */
    arch: string;
  }

  /** The `mode` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IMode {
    /** Explicit headless implementation. */
    headless: "chromium";

    /** Exact viewport scale. */
    deviceScaleFactor: number;
  }

  /** The `graphics` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IGraphics {
    /** Requested ANGLE/backend selection. */
    requestedBackend: string;

    /** Actual canvas graphics API. */
    api: "webgl" | "webgl2";

    /** Runtime-reported WebGL vendor. */
    vendor: string;

    /** Runtime-reported WebGL renderer. */
    renderer: string;
  }

  /** The `runtimeClosure` of `IAutoMovieCaptureRuntimeIdentity`. */
  export interface IRuntimeClosure {
    /** Capture-closure schema and semantics. */
    protocolVersion: "automovie.capture-runtime-closure.v1";

    /** Canonical digest of the complete package and browser-support identity. */
    contentDigest: string;

    /** Complete dependency-closed installed package generations. */
    packages: Array<IAutoMovieCaptureRuntimeIdentity.IRuntimeClosurePackage>;

    /**
     * Browser support closure, or the explicit unsealed system-channel
     * boundary.
     */
    browserSupport:
      | IAutoMovieCaptureRuntimeIdentity.IRuntimeClosureBrowserSupportContentSealed
      | IAutoMovieCaptureRuntimeIdentity.IRuntimeClosureBrowserSupportSystemChannelUnsealed;
  }
}
