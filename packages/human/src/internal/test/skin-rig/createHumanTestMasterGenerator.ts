import type { IAutoMovieCompilerGenerator } from "@automovie/compiler";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { prepareHumanSkinSurface } from "../../model/prepareHumanSkinSurface";
import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { prepareRegisteredHumanSkin } from "../../skin-rig/prepareRegisteredHumanSkin";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";

type IMasterSkinData = Omit<
  IAutoMovieHumanPreparedSkin,
  "coordinate" | "locate" | "instantiate"
>;

/**
 * Create a test-only compiler generator whose `masterSurface` and `masterSkin`
 * queries are both pure invariant leaves (`edges.length === 0`) so
 * `@automovie/compiler`'s bounded `IAutoMovieCompilerSharedStore` can share
 * both packed surfaces and bound skins across compiler sessions.
 *
 * `masterSkin` takes the packed neutral surface rather than calling
 * `masterSurface` through the query context, so neither query records child
 * edges that would exclude it from cross-session sharing.
 */
export function createHumanTestMasterGenerator(builders?: {
  /** Equivalent implementations of this fixture may share both queries. */
  readonly version?: string;
  readonly buildSurface?: (
    params: IAutoMovieHumanParameters,
  ) => IAutoMovieResult<
    IRegisteredHumanConstruction.IPacked,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    null
  >;
  readonly bindSkin?: (
    surface: IRegisteredHumanConstruction.IPacked,
  ) => IMasterSkinData;
}): IAutoMovieCompilerGenerator {
  const buildSurface =
    builders?.buildSurface ??
    ((params: IAutoMovieHumanParameters) =>
      prepareHumanSkinSurface(createRegisteredHumanSurvey({ params })));
  const bindSkin =
    builders?.bindSkin ??
    ((surface: IRegisteredHumanConstruction.IPacked): IMasterSkinData => {
      const {
        coordinate: _coordinate,
        locate: _locate,
        instantiate: _instantiate,
        stages: _stages,
        ...rest
      } = prepareRegisteredHumanSkin(surface, "human-realistic").prepared;
      return { ...rest, stages: [] };
    });

  return {
    version: builders === undefined
      ? "human-test-master"
      : builders.version ? `human-test-fixture:${builders.version}` : undefined,
    products: {
      humanTestMaster: ["skinPreparation", "skin"],
    } as unknown as IAutoMovieCompilerGenerator["products"],
    install(registry) {
      const masterSurface = registry.register<
        IAutoMovieHumanParameters,
        IRegisteredHumanConstruction.IPacked,
        IAutoMovieModelReader.Finding
      >({
        name: "human.test.masterSurface",
        execute: (_context, { input }) => buildSurface(input),
      });
      const masterSkin = registry.register<
        IRegisteredHumanConstruction.IPacked,
        IMasterSkinData,
        IAutoMovieModelReader.Finding
      >({
        name: "human.test.masterSkin",
        execute: (_context, { input }) => ({
          success: true,
          value: bindSkin(input),
        }),
      });
      return (request) => ({
        product: ((source: unknown, demand: { readonly type: string }) => {
          const declaration = source as {
            readonly params: IAutoMovieHumanParameters;
          };
          const surface = request.run({}, (context) =>
            masterSurface(context, { input: declaration.params }),
          );
          if (demand.type !== "skin" || !surface.success) return surface;
          return request.run({}, (context) =>
            masterSkin(context, { input: surface.value }),
          );
        }) as never,
      });
    },
  };
}
