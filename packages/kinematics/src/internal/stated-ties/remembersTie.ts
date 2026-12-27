import type { ITieGround } from "./ITieGround";

/** Whether what a stated tie asks at a second depends on the movement before it. */
export function remembersTie({ tie }: ITieGround): boolean {
  return tie.changes ||
    tie.members.some((one): boolean => one.type === "direction" && one.direction >= 3);
}
