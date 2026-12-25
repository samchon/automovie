import type { IAutoMovieCompilerGenerator } from "@automovie/compiler";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { prepareHumanSkinSurface } from "../../model/prepareHumanSkinSurface";
import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import { bindRegisteredHumanSkin } from "../../skin-rig/bindRegisteredHumanSkin";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";

type IMasterSkinData = Omit<
  IAutoMovieHumanPreparedSkin,
  "coordinate" | "locate" | "instantiate"
>;

/**
 * Test-only compiler generator registering pure invariant queries for full-human
 * master surfaces and bound skins so `@automovie/compiler`'s bounded
 * `IAutoMovieCompilerSharedStore` shares immutable fixtures across test files
 * with canonical content keying and per-reader copy isolation.
 */
export const HUMAN_TEST_MASTER_GENERATOR: IAutoMovieCompilerGenerator = {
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
      execute: (_context, { input }) =>
        prepareHumanSkinSurface(createRegisteredHumanSurvey({ params: input })),
    });
    const masterSkin = registry.register<
      IAutoMovieHumanParameters,
      IMasterSkinData,
      IAutoMovieModelReader.Finding
    >({
      name: "human.test.masterSkin",
      execute: (context, key) => {
        const surface = masterSurface(context, key);
        if (!surface.success) return surface;
        const {
          coordinate: _coordinate,
          locate: _locate,
          instantiate: _instantiate,
          stages: _stages,
          ...rest
        } = bindRegisteredHumanSkin(surface.value, "human-realistic").prepared;
        return { success: true, value: { ...rest, stages: [] } };
      },
    });
    return (request) => ({
      product: ((source: unknown, demand: { readonly type: string }) => {
        const declaration = source as {
          readonly params: IAutoMovieHumanParameters;
        };
        return demand.type === "skin"
          ? request.run({}, (context) =>
              masterSkin(context, { input: declaration.params }),
            )
          : request.run({}, (context) =>
              masterSurface(context, { input: declaration.params }),
            );
      }) as never,
    });
  },
};
