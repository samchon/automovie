import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanGymnasticsWheel } from "@automovie/interface";

/** Read contiguous plant windows and convert each endpoint angle once. */
export function readGymnasticsWheelContacts(
  wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel,
  spokes: readonly IAutoMovieMotionHumanGymnasticsWheel.ISpoke[],
  ratioOf: (angle: number) => number,
): IAutoMovieMotionHumanContactWindow[] {
  const runs: IContactRun[] = [];
  // A joint's running window is its last run, and the last row it bore at,
  // by the joint's bone index.
  const latest: (IContactRun | undefined)[] = [];
  wheel.rows.forEach(
    (row: IAutoMovieMotionHumanGymnasticsWheel.IRow, index: number): void => {
      const spoke: IAutoMovieMotionHumanGymnasticsWheel.ISpoke =
        spokes[row.bears]!;
      for (const bone of spoke.bones) {
        const running: IContactRun | undefined =
          latest[AutoMovieEngineBoneIndex[bone]];
        if (running !== undefined && running.row === index - 1) {
          running.end = row.angle;
          running.row = index;
        } else {
          const run: IContactRun = {
            part: bone,
            start: row.angle,
            end: row.angle,
            row: index,
            support: spoke.support,
          };
          runs.push(run);
          latest[AutoMovieEngineBoneIndex[bone]] = run;
        }
      }
    },
  );
  const endpointAngles = new Set<number>();
  for (const run of runs) {
    endpointAngles.add(run.start);
    endpointAngles.add(run.end);
  }
  const ratios = new Map<number, number>();
  for (const angle of endpointAngles) ratios.set(angle, ratioOf(angle));
  return runs.map(
    (run: IContactRun): IAutoMovieMotionHumanContactWindow => ({
      part: run.part,
      kind: "plant",
      start: ratios.get(run.start)!,
      end: ratios.get(run.end)!,
      support: run.support,
    }),
  );
}

/**
 * One ordered contact run before its fixed geometric endpoint angles become
 * times.
 */
interface IContactRun {
  /**
   * The bone that bears throughout this contiguous run.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * The first bearing row's angle, degrees.
   */
  start: number;

  /**
   * The last bearing row's angle, degrees.
   */
  end: number;

  /**
   * The last bearing row's index, used only to join contiguous rows.
   */
  row: number;

  /**
   * The support retained from the run's first row, as in the original contact
   * rule.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
