/**
 * The penalties that a group goes through while its rows do not hold.
 *
 * The first is that of a group that no earlier descent held. Past the last one a
 * remaining violation is judged. Between two of them the rows weigh ten times as
 * much, as in algorithm 17.4 of Nocedal and Wright.
 */
export const PENALTIES: readonly number[] = [1e1, 1e2, 1e3, 1e4, 1e5, 1e6];
