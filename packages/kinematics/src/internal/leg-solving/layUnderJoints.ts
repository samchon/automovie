import { lookUntil } from "../span-correcting/lookUntil";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ICorrected } from "./ICorrected";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { compareScores } from "./compareScores";
import { moveRound } from "./moveRound";
import { scoreMovement } from "./scoreMovement";

/**
 * Lay the masses of a step once more, under the joints that are played.
 *
 * The joints are corrected behind the masses, so what they turn then is not what the masses were laid for. A
 * millimetre that comes and goes within a few hundredths of a second takes the load off a sole. The corrections stay,
 * so nothing is solved again and the roots move by no more than those millimetres.
 *
 * @param start The movement on which the masses of the round were laid. It holds none of this step.
 * @param corrected The end of the round, whose contacts do not bear all of it.
 * @returns The movement with what stood against the places of its masses, or `null` where it misses no less than before.
 */
export function layUnderJoints(
  timed: ITimed,
  start: Pick<IMovement, "led" | "masses">,
  corrected: ICorrected,
  step: number,
  targets: readonly IPosedTarget[],
  part: string,
  asked: Parameters<typeof moveRound>[6],
): (Pick<ICorrected, "movement" | "look"> & Pick<ReturnType<typeof moveRound>, "held">) | null {
  const { movement: played, look } = corrected;
  const { movement, held, isMoved, timed: told, release }: ReturnType<typeof moveRound> = moveRound(
    timed, { ...played, led: start.led, masses: start.masses }, played, step, targets, part, asked, played.corrections,
  );
  if (!isMoved) return null;
  const looked: ReturnType<typeof checkMovement> = checkMovement(
    told, movement, step, look, [], lookUntil(timed, targets), look.distances,
  );
  if (!looked.success) return null;
  const [after, before] = [looked.value, look].map(({ checked }) => scoreMovement(timed.staging, checked));
  const tell = (one: typeof looked.value): string => one.checked.violations.map(({ of, interval, remains }) => `${"statement" in of ? of.statement.path.join("/") : JSON.stringify(of).slice(0, 90)} ${interval.start.toFixed(3)}-${interval.end.toFixed(3)} ${remains.value.toFixed(5)}`).join(" ; ");
  console.log(`DBGS ${part} before ${JSON.stringify(before)} :: ${tell(look)}`);
  console.log(`DBGS ${part} after ${JSON.stringify(after)} :: ${tell(looked.value)}`);
  if (compareScores(after!, before!) >= 0) return null;
  release();
  return { movement, look: looked.value, held };
}
