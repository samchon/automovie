import { AutoMovieEngineProduction } from "@automovie/engine";
import type {
  AutoMovieGuidePass,
  IAutoMovieProductionRenderFrame,
  IAutoMovieProductionRenderLayer,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { sameFilmProductionRenderLayers } from "../../../../tooling/test-runner/src/support/engine/sameFilmProductionRenderLayers";

/**
 * Selects render layers for beauty and all five structural passes, checking
 * copy isolation, heavier-layer selection, incoming tie precedence and fade
 * preservation/full structural weight.
 *
 * Scenarios:
 *
 * 1. Preserve beauty blend weights after mutating the earlier returned copy.
 * 2. Select outgoing/incoming heavier neighbours for all five structural passes.
 * 3. Select the incoming layer at an exact mask-pass tie.
 * 4. Keep singleton fade weight for beauty and full weight for depth.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe copy isolation, complementary beauty layers, structural winner and tie selection, and singleton fade weights.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls productionRenderLayersForPass for beauty and each structural pass. It mutates one returned beauty layer and reads later output, then checks both weight orders, equal weights and a singleton fade.
 * @evidence contracts/development/testing.md#independent-expectations Authored weights directly identify the larger layer. At a tie the incoming layer wins the structural mask. Beauty keeps the supplied fade and blend weights, while the selected structural layer is represented at full weight.
 */
export function test_engine_film_production_pass_layers(): void {
  const outgoingHeavy: IAutoMovieProductionRenderFrame = frame([
    { shot: "a", sourceFrame: 20, weight: 0.75 },
    { shot: "b", sourceFrame: 3, weight: 0.25 },
  ]);
  const beauty: IAutoMovieProductionRenderLayer[] =
    AutoMovieEngineProduction.productionRenderLayersForPass(
      outgoingHeavy,
      "beauty",
    );
  beauty[0]!.weight = 0;
  TestValidator.predicate(
    "beauty keeps the sampled blend and returns a copy",
    sameFilmProductionRenderLayers(
      AutoMovieEngineProduction.productionRenderLayersForPass(
        outgoingHeavy,
        "beauty",
      ),
      [
        { shot: "a", sourceFrame: 20, weight: 0.75 },
        { shot: "b", sourceFrame: 3, weight: 0.25 },
      ],
    ) && nclose(beauty[0]!.weight, 0),
  );

  const structural: AutoMovieGuidePass[] = [
    "depth",
    "mask",
    "normal",
    "outline",
    "pose",
  ];
  const incomingHeavy: IAutoMovieProductionRenderFrame = frame([
    { shot: "a", sourceFrame: 21, weight: 0.25 },
    { shot: "b", sourceFrame: 4, weight: 0.75 },
  ]);
  TestValidator.predicate(
    "structural passes select the heavier layer at full weight",
    structural.every(
      (pass: AutoMovieGuidePass): boolean =>
        sameFilmProductionRenderLayers(
          AutoMovieEngineProduction.productionRenderLayersForPass(
            outgoingHeavy,
            pass,
          ),
          [{ shot: "a", sourceFrame: 20, weight: 1 }],
        ) &&
        sameFilmProductionRenderLayers(
          AutoMovieEngineProduction.productionRenderLayersForPass(
            incomingHeavy,
            pass,
          ),
          [{ shot: "b", sourceFrame: 4, weight: 1 }],
        ),
    ),
  );
  TestValidator.predicate(
    "an exact tie selects the incoming layer",
    sameFilmProductionRenderLayers(
      AutoMovieEngineProduction.productionRenderLayersForPass(
        frame([
          { shot: "a", sourceFrame: 20, weight: 0.5 },
          { shot: "b", sourceFrame: 3, weight: 0.5 },
        ]),
        "mask",
      ),
      [{ shot: "b", sourceFrame: 3, weight: 1 }],
    ),
  );
  const fading: IAutoMovieProductionRenderFrame = frame([
    { shot: "f", sourceFrame: 9, weight: 0.25 },
  ]);
  TestValidator.predicate(
    "a fading layer is full weight for structure and faded for beauty",
    sameFilmProductionRenderLayers(
      AutoMovieEngineProduction.productionRenderLayersForPass(fading, "depth"),
      [{ shot: "f", sourceFrame: 9, weight: 1 }],
    ) &&
      sameFilmProductionRenderLayers(
        AutoMovieEngineProduction.productionRenderLayersForPass(fading, "beauty"),
        [{ shot: "f", sourceFrame: 9, weight: 0.25 }],
      ),
  );
}

function frame(
  layers: IAutoMovieProductionRenderFrame["layers"],
): IAutoMovieProductionRenderFrame {
  return {
    globalFrame: 4,
    timelineFrame: 4,
    timeSeconds: 4 / 24,
    layers,
  };
}
