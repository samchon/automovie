import type { IPasses } from "./IPasses";

/**
 * The same services for a movement that only other statements read and that nobody sees.
 *
 * Its answers are kept under names of their own, so none takes the place of an answer about the
 * movement that is played. What it finds is told to nobody.
 *
 * @param part What the name of each of its answers ends with. Empty for work whose answers are
 *   those of the played movement too.
 */
export function passesAside(passes: IPasses, part: string): IPasses {
  const under = <Props, Answer>(
    service: (unit: string, props: Props) => Answer,
  ) =>
    (unit: string, props: Props): Answer => service(`${unit}${part}`, props);
  return {
    ...passes,
    admitRig: under(passes.admitRig),
    readStaging: under(passes.readStaging),
    findReads: under(passes.findReads),
    layWay: under(passes.layWay),
    timeWay: under(passes.timeWay),
    playWay: under(passes.playWay),
    solveTimes: under(passes.solveTimes),
    layBase: under(passes.layBase),
    placeContacts: under(passes.placeContacts),
    solvePose: under(passes.solvePose),
    layApproach: under(passes.layApproach),
    moveMass: under(passes.moveMass),
    fly: under(passes.fly),
    simulateLoose: under(passes.simulateLoose),
    proveMass: under(passes.proveMass),
    measureClearances: under(passes.measureClearances),
    checkBase: under(passes.checkBase),
    writeMotion: under(passes.writeMotion),
    reportStaging: under(passes.reportStaging),
    tell: () => undefined,
  };
}
