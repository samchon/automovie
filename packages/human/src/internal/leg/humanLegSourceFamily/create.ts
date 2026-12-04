import type { IAutoMovieHumanFootSource, IAutoMovieHumanLegSourceFamily, IAutoMovieHumanLegWalk, IAutoMovieHumanSiteRegionControls, IAutoMovieHumanSourceDefinition, IAutoMovieHumanWalkPart, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanFootSource } from "../../../generation/AutoMovieHumanFootSource";
import { AutoMovieHumanLegRegion } from "../../../generation/AutoMovieHumanLegRegion";
import { AutoMovieHumanLegWalk } from "../../../generation/AutoMovieHumanLegWalk";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";
import { AutoMovieHumanSiteRegionControls } from "../../../generation/AutoMovieHumanSiteRegionControls";

export function create(
  input: IAutoMovieHumanLegSourceFamily.IInput,
): IAutoMovieHumanLegSourceFamily.IOutput {
  let initial: IAutoMovieHumanLegWalk.IDefinition | undefined;
  let coupled: IAutoMovieHumanLegWalk.IDefinition | undefined;
  let ankle: IAutoMovieHumanLegSourceFamily.IAnkle | undefined;
  let completing: boolean = false;
  let local: LocalResult | undefined;
  function regional(): ILocal {
    if (local !== undefined) {
      if (!local.success) throw local.error;
      return local.value;
    }
    try {
      const chartResult: IAutoMovieResult<IAutoMovieHumanWalkPart.ISource> =
        AutoMovieHumanLegWalk.source(
          input.name,
          input.bones,
          input.law,
          input.gap,
        );
      if (!chartResult.success) throw new Error(chartResult.reason);
      const chart: IAutoMovieHumanWalkPart.ISource = chartResult.value;
      const controls: IAutoMovieHumanSiteRegionControls.IOutput =
        AutoMovieHumanSiteRegionControls.create(chart.input, "calf");
      const distal: IAutoMovieHumanFootSource.IRegion =
        AutoMovieHumanLegRegion.fromControls(controls.local);
      const value: ILocal = { chart, controls, distal };
      local = { success: true, value };
      return value;
    } catch (error: unknown) {
      local = { success: false, error };
      throw error;
    }
  }
  function base(): IAutoMovieHumanLegWalk.IDefinition {
    if (initial !== undefined) return initial;
    const region: ILocal = regional();
    initial = {
      ...AutoMovieHumanSiteDefinition.publish(
        region.controls.prepare(region.chart.input),
      ),
      ankleStation: region.chart.station(2, 1),
      distal: region.distal,
    };
    return initial;
  }
  function full(): IAutoMovieViewPart {
    if (completing)
      throw new Error(
        `The actual coupled ${input.name} completion was reentered before publication`,
      );
    completing = true;
    try {
      input.complete?.();
      if (coupled === undefined || coupled.part === null)
        throw new Error(
          `The actual coupled ${input.name} parent is unresolved: ${JSON.stringify(coupled?.diagnostics ?? [])}`,
        );
      return coupled.part;
    } finally {
      completing = false;
    }
  }
  return {
    current: (): IAutoMovieHumanLegWalk.IDefinition => coupled ?? base(),
    ankle(): IAutoMovieHumanLegSourceFamily.IAnkle {
      if (ankle !== undefined) return ankle;
      const region: ILocal = regional();
      ankle = {
        ankleStation: region.chart.station(2, 1),
        source: AutoMovieHumanFootSource.fromRegion(region.distal, full),
      };
      return ankle;
    },
    bind(
      parent: IAutoMovieHumanSourceDefinition,
      station: number,
    ): IAutoMovieHumanLegWalk.IDefinition {
      coupled = AutoMovieHumanLegWalk.reparent(base(), {
        definition: parent,
        station,
      });
      return coupled;
    },
  };
}

type LocalResult = ILocalSuccess | ILocalFailure;

interface ILocalSuccess {
  success: true;
  value: ILocal;
}

interface ILocalFailure {
  success: false;
  error: unknown;
}

/*
 * One actual bone chart and its independently prepared calf/ankle scalar
 * family.
 */
interface ILocal {
  /*
   * Original unsolved site inputs and bone/share station map.
   */
  chart: IAutoMovieHumanWalkPart.ISource;

  /*
   * Shared local C2 coefficients, independent site constraints and full-source
   * connection.
   */
  controls: IAutoMovieHumanSiteRegionControls.IOutput;

  /*
   * Same bounded contact authority retained by the leg and foot, without
   * full-parent demand.
   */
  distal: IAutoMovieHumanFootSource.IRegion;
}
