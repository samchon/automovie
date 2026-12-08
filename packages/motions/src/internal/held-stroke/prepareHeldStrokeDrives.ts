import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The drives of a held tool's articulations across a span of the work.
 * Parameter context: The action's context.
 * Parameter tool: The held tool's subject.
 * Parameter drive: The articulations and their target travels.
 * Parameter duration: The work's duration, seconds.
 * Parameter start: Seconds at which the drives start.
 * Parameter end: Seconds at which they reach their targets.
 * Returns: One drive per articulation.
 * When the tool has no such articulation or a target
 * lies outside its travel.
 */
export function prepareHeldStrokeDrives(
  context: IAutoMovieMotionHumanActionContext<object>,
  tool: string,
  drive: readonly IAutoMovieMotionHumanHeldWork.IDrive[],
  duration: number,
  start: number,
  end: number,
): IAutoMovieMotionPropDrive[] {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(tool);
  const state: Readonly<Record<string, number>> =
    reader.state?.(context.offset) ?? {};
  return drive.map(
    (d: IAutoMovieMotionHumanHeldWork.IDrive): IAutoMovieMotionPropDrive => {
      const site: IAutoMovieAffordance | undefined =
        reader.prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === d.articulation,
        );
      const travel: number | undefined = site?.travel;
      if (site === undefined || travel === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "drive",
          value: d.articulation,
          feasible: null,
          reason: `${tool} has no articulation called ${d.articulation}`,
          fix: "name an articulation the held prop declares with its travel",
        });
      if (d.to < 0 || d.to > travel)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "drive",
          value: d.to,
          feasible: { kind: "range", minimum: 0, maximum: travel, unit: "" },
          reason: `${d.articulation} travels from 0 to ${travel}`,
          fix: "drive the articulation within its travel",
        });
      const rest: number = state[d.articulation] ?? 0;
      const span: number = Math.max(end - start, 1e-9);
      return {
        prop: tool,
        articulation: d.articulation,
        start: start / duration,
        end: end / duration,
        travel: (t: number): number => {
          const u: number = Math.min(1, Math.max(0, (t - start) / span));
          // A blend of the two ends lands on each exactly, so a drive
          // back to a stop never overshoots it by a rounding.
          const s: number = u * u * (3 - 2 * u);
          return rest * (1 - s) + d.to * s;
        },
      };
    },
  );
}
