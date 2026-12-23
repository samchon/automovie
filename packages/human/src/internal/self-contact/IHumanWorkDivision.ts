/**
 * Divide independent work among threads.
 *
 * It takes a kind of `HUMAN_CONTACT_WORK` and what its items share. The
 * returned function gives the answers in the order of its items, equal to those
 * of one thread, so a stored result needs no note of it.
 */
export interface IHumanWorkDivision {
  (kind: string, shared: unknown): (items: readonly unknown[]) => unknown[];
}
