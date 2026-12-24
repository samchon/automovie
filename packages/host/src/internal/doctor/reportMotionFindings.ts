import type { IAutoMovieMotionError } from "@automovie/interface";

/**
 * Group dependent refusals after their first dropped action in each preparation.
 *
 * @todo Waits for the engine's audit to give each `IAutoMovieMotionError` the
 *   path of its declaration in the authored tree. Then that path replaces the
 *   performer, the act and the instance as the group.
 */
export function reportMotionFindings(
  errors: readonly IAutoMovieMotionError[],
  write: (line: string) => void,
): boolean {
  interface IGroup {
    readonly performer: string;
    readonly act: string;
    readonly instance: number;
    readonly errors: IAutoMovieMotionError[];
  }
  const byPerformer: Map<string, Map<string, Map<number, IGroup>>> = new Map();
  const groups: IGroup[] = [];
  let success: boolean = true;
  for (const error of errors) {
    const root: IAutoMovieMotionError.IDroppedAction = error.causedBy ?? error;
    let byAct: Map<string, Map<number, IGroup>> | undefined =
      byPerformer.get(root.performer);
    if (byAct === undefined) {
      byAct = new Map();
      byPerformer.set(root.performer, byAct);
    }
    let byInstance: Map<number, IGroup> | undefined = byAct.get(root.act);
    if (byInstance === undefined) {
      byInstance = new Map();
      byAct.set(root.act, byInstance);
    }
    let group: IGroup | undefined = byInstance.get(root.instance);
    if (group === undefined) {
      group = {
        performer: root.performer,
        act: root.act,
        instance: root.instance,
        errors: [error],
      };
      byInstance.set(root.instance, group);
      groups.push(group);
    } else group.errors.push(error);
    if (error.severity === "error") success = false;
  }
  for (const group of groups) {
    write(
      `motion ${JSON.stringify([group.performer, group.act, group.instance])}`,
    );
    for (const error of group.errors.sort((
      a: IAutoMovieMotionError,
      b: IAutoMovieMotionError,
    ): number =>
      Number(a.causedBy !== undefined) - Number(b.causedBy !== undefined))) {
      write(
        `  ${error.causedBy === undefined ? "root" : "cascade"} ${error.severity} ${error.performer} ${error.act} #${error.instance} ${error.path} ${error.reason} ${error.fix}`,
      );
    }
  }
  return success;
}
