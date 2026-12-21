import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyLawCompose } from "../body-anatomy/body-law/humanBodyLawCompose";
import { humanBodyLawSourcesFromDefinition } from "../body-anatomy/body-law/humanBodyLawSourcesFromDefinition";
import { humanBodyPreparationBodyInput } from "../body-anatomy/body-preparation/humanBodyPreparationBodyInput";
import { humanMassInterimSeat } from "../body-anatomy/mass-interim/humanMassInterimSeat";
import { humanSpineStations } from "../kinematics/skeleton-law/humanSpineStations";
import { humanFinding } from "../model/humanFinding";
import { humanTrunkLandmarksAxisAt } from "../trunk/trunk-landmarks/humanTrunkLandmarksAxisAt";
import { humanChartLandmarks } from "./humanChartLandmarks";
import { registeredHumanBind } from "./registeredHumanBind";
import { registeredTrunkSketch } from "./registeredTrunkSketch";

// Use the bilateral source factories without completing an independent
// calibration skeleton. Their cached hand records also place the digit lofts.
export function registeredHumanSources(
  definition: IHumanBodyDefinition,
  skeleton: IAutoMovieHumanSharedSkeleton,
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[],
  producer: string,
): IAutoMovieResult<IAutoMovieHumanBodyLaw.IDefinition, ReturnType<typeof humanFinding>, null> {
  function refused(
    errors: readonly IAutoMovieGeometryError[],
  ): IAutoMovieResult.IFailure<null, ReturnType<typeof humanFinding>> {
    return {
      success: false,
      value: null,
      errors: errors.map((error: IAutoMovieGeometryError): ReturnType<typeof humanFinding> => ({
        ...humanFinding(producer, "unsupported", ["human", "parameters"],
          error.expected, error.reason, error.path),
        fix: error.fix,
      })),
    };
  }

  const source: IAutoMovieHumanBodySources.IOriginal = humanBodyLawSourcesFromDefinition(definition);
  const common: ReturnType<typeof source.common> = source.common();
  if (!common.success) return refused(common.errors);
  const head: ReturnType<typeof source.headSource> = source.headSource();
  if (!head.success) return refused(head.errors);
  const boundary: ReturnType<typeof source.neckBoundary> = source.neckBoundary();
  if (!boundary.success) return refused(boundary.errors);
  const rest: IAutoMovieHumanLimbRest.IOutput = source.limbRest();
  const left: ReturnType<typeof rest.arm> = rest.arm("left");
  const right: ReturnType<typeof rest.arm> = rest.arm("right");
  if (!left.success || !right.success)
    return refused([...(left.success ? [] : left.errors), ...(right.success ? [] : right.errors)]);
  const paired: ReturnType<typeof registeredHumanBind> = registeredHumanBind(
    skeleton, bind, humanChartLandmarks(head.value, { left: left.value, right: right.value }, rest), producer,
  );
  if (!paired.success) return paired;

  const trunk: ReturnType<typeof source.trunkSolution> = source.trunkSolution();
  if (!trunk.success) return refused(trunk.errors);
  const body: ReturnType<typeof humanBodyPreparationBodyInput> = humanBodyPreparationBodyInput(source, definition);
  if (!body.success) return refused(body.errors);
  const [lumbar, thoracic]: [number, number] = humanSpineStations(source.stature);
  const sketch: ReturnType<typeof registeredTrunkSketch> = registeredTrunkSketch(
    paired.value,
    [
      AutoMovieGeometryCurveMath64.mix(rest.leg("left").hip, rest.leg("right").hip, 0.5),
      humanTrunkLandmarksAxisAt(trunk.value.landmarks, lumbar),
      humanTrunkLandmarksAxisAt(trunk.value.landmarks, thoracic),
      head.value.skeleton.neckBase,
    ],
    body.value.trunk.views, producer,
  );
  if (!sketch.success) return sketch;
  const chart = body.value.trunk;
  if (chart.views !== sketch.value) {
    // Keep the apex offset relative to the chest wall. Both the trunk
    // and the two bound legs must sample the same relocated seat field.
    if (chart.breast) {
      const before = chart.views.sites.find((s) => s.site === "chest")!;
      const after = sketch.value.sites.find((s) => s.site === "chest")!;
      const [x, , z] = chart.breast.target;
      chart.breast = { ...chart.breast, target: [x + (after.back - before.back), after.y, z] };
    }
    if (chart.seat && chart.views.perineum.y !== sketch.value.perineum.y)
      chart.seat = humanMassInterimSeat(
        definition.measures, source.limbs.legs.scale, sketch.value.perineum.y,
      );
    chart.views = sketch.value;
  }
  source.body = body.value;
  const standing: IAutoMovieHumanBodyCalibration = {
    stature: source.stature, chains: [], events: [], poles: [], apertures: [],
    eyes: head.value.eyes, head: head.value.landmarks, trunk: trunk.value.landmarks,
    diagnostics: source.diagnostics,
  };
  const result: ReturnType<typeof humanBodyLawCompose> = humanBodyLawCompose({
    type: "prepared",
    params: definition.params,
    prepared: {
      ...source,
      ...common.value,
      neckConnection: boundary.value.connection,
      seat: boundary.value.seat,
      head: head.value,
      standing,
      anatomy: { bones: paired.value, hands: { left: left.value.hand, right: right.value.hand } },
      // The original solution records the measurement frame. The placed
      // loft and ports consume the registered views above.
      trunkPlacement: { solution: trunk.value, calibration: standing },
    },
  });
  if (!result.success) return refused(result.errors);
  if (result.value.diagnostics.length)
    return {
      success: false, value: null,
      errors: result.value.diagnostics.map(({ producer: owner, contract, detail }) =>
        humanFinding(producer, "unsupported", ["human", "parameters"], contract, detail, owner)),
    };
  return { success: true, value: result.value };
}
