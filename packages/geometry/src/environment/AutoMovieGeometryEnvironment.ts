import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieGeometryError,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieRouteError,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { environmentGround } from "../internal/environment-runtime/environmentGround";
import { environmentSight } from "../internal/environment-runtime/environmentSight";
import { installEnvironment } from "../internal/environment-runtime/installEnvironment";
import { loadedDeckGround } from "../internal/environment-runtime/loadedDeckGround";
import { planLinkRoute as planLinkRouteInternal } from "../internal/environment-runtime/planLinkRoute";
import { bindPartSpaceQuantities as bindPartSpaceQuantitiesInternal } from "../internal/part-model/bindPartSpaceQuantities";
import { expandPartSpaceRepeat as expandPartSpaceRepeatInternal } from "../internal/part-model/expandPartSpaceRepeat";
import { digestPlainContent } from "../internal/plain-content/digestPlainContent";
import { askRoute } from "../internal/route-plan/askRoute";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /** Install the environment family in the owning compiler's registry. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
    resolveSpace?: Parameters<typeof installEnvironment>[1],
    resolvePartUse?: Parameters<typeof installEnvironment>[2],
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(registry, resolveSpace, resolvePartUse);
  }

  /**
   * Evaluate demanded visibility relations through portal-clipped openings.
   * Performs zero visibility work when `demands` is empty.
   */
  export function evaluateSights(
    props: environmentSight.IProps,
  ): readonly environmentSight.IAnswer[] {
    return environmentSight(props);
  }

  /**
   * Check a piecewise-linear camera path against a backdrop's minimum viewing
   * distance using exact analytical segment-to-AABB distance intervals.
   */
  export function checkBackdropDistance(
    props: Parameters<typeof environmentSight.checkBackdropDistance>[0],
  ): ReturnType<typeof environmentSight.checkBackdropDistance> {
    return environmentSight.checkBackdropDistance(props);
  }

  /**
   * Evaluate a space hierarchy's named quantities (`draw`, `values`, `bindings`, `seed`)
   * and bind expressions across `layout`, `places`, `openings`, `ways`, and `children`.
   * Pure and idempotent on already-bound spaces.
   */
  export function bindPartSpaceQuantities(
    space: Parameters<typeof bindPartSpaceQuantitiesInternal>[0],
    options?: Parameters<typeof bindPartSpaceQuantitiesInternal>[1],
  ): ReturnType<typeof bindPartSpaceQuantitiesInternal> {
    return bindPartSpaceQuantitiesInternal(space, options);
  }

  /**
   * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
   * applying F24 count validation and `floor(length / spacing)` span sizing.
   */
  export function expandPartSpaceRepeat(
    repeat: IAutoMoviePartSpace.IChildRepeat,
    sourcePath: readonly (string | number)[] = [],
  ): {
    readonly keys: readonly string[];
    readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  } {
    return expandPartSpaceRepeatInternal(repeat, sourcePath);
  }

  /**
   * Build walkable ground and route consumers from a neutral loaded deck spine
   * (ordered 3D world nodes such as a settled bridge deck) without importing any
   * physics solver. Preserves usable bays alongside indexed findings when any bay
   * is degenerate.
   */
  export function prepareLoadedDeck(props: {
    readonly entryId: string;
    readonly spaceId: string;
    readonly width: number;
    readonly nodes: readonly IAutoMovieVector3[];
    readonly material?: IAutoMovieSurface["material"];
    readonly depth?: number;
  }): IAutoMovieResult<
    ILoadedDeckReader,
    IAutoMovieGeometryError,
    ILoadedDeckReader | null
  > {
    const built = loadedDeckGround({ ...props, digest: digestPlainContent });
    if (!built.success && built.value === null) {
      return { success: false, value: null, errors: built.errors };
    }
    const { patches, shapes } = built.value!;
    const sample = environmentGround(patches, new Set([props.spaceId]));
    const value: ILoadedDeckReader = {
      shapes,
      ground: (point) => sample(point),
      route: ({ obstacles, ...rest }) =>
        askRoute({
          ...rest,
          scene: obstacles && obstacles.length > 0 ? [...shapes, ...obstacles] : shapes,
        }),
    };
    return built.success
      ? { success: true, value }
      : { success: false, value, errors: built.errors };
  }

  /** Walkable ground and route consumers over a neutral loaded deck spine. */
  export interface ILoadedDeckReader {
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly ground: (
      point: IAutoMovieEnvironmentGround.IPoint,
    ) => IAutoMovieEnvironmentGround | null;
    readonly route: (
      request: Omit<IAutoMovieRoutePlan.IProps, "scene"> & {
        readonly obstacles?: readonly IAutoMovieEnvironmentCollisionShape[];
      },
    ) => IAutoMovieResult<
      IAutoMovieRoutePlan.IRoute,
      IAutoMovieGeometryError | IAutoMovieRouteError,
      IAutoMovieRoutePlan.IRoute | null
    >;
  }

  /**
   * Route a body through a compiled environment route graph using its physical travel
   * manners (floor, holds, fluid, carrier, none) without opening non-floor links for
   * walking-only bodies.
   */
  export function planLinkRoute(
    props: IPlanLinkRouteProps,
  ): IAutoMovieResult<ILinkRoute, ILinkRouteError, ILinkRoute | null> {
    return planLinkRouteInternal(props);
  }

  /** Request to route a body over an environment route graph by physical manner limits. */
  export interface IPlanLinkRouteProps {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    readonly from: string;
    readonly to: string;
    readonly body: IAutoMovieRoutePlan.IBody;
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => number | null;
    readonly onLinkOpened?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => void;
  }

  /** One traversed link piece of a graph route, holding no pose and no time. */
  export interface ILinkRoutePiece {
    readonly connectorId: string;
    readonly from: string;
    readonly to: string;
    readonly length: number;
    readonly support: IAutoMovieRouteManner.Support;
    readonly manner?: string;
    readonly holds?: readonly IAutoMovieVector3[];
  }

  /** Solved route over graph links. */
  export interface ILinkRoute {
    readonly pieces: readonly ILinkRoutePiece[];
    readonly length: number;
  }

  /** Category of physical limit or missing capability that blocked a graph route. */
  export type LinkRouteErrorKind =
    | "missing-manner"
    | "headroom"
    | "width"
    | "hold-reach"
    | "unsupported-span"
    | "depth"
    | "missing-site"
    | "disconnected";

  /** Physical limit or missing capability that blocked a graph route. */
  export interface ILinkRouteError extends IAutoMovieErrorBase<"route", LinkRouteErrorKind> {
    readonly connectorId: string | null;
    readonly support: IAutoMovieRouteManner.Support | null;
    readonly manner: string | null;
    readonly measured: number | null;
    readonly bound: number | null;
  }
}
