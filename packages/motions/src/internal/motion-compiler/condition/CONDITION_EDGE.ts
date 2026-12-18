/**
 * Seconds a breach's ends are placed to, four units of rounding.
 *
 * `solve_event_equation` of SciPy solves an event to `xtol = 4 * EPS`,
 * `scipy/integrate/_ivp/ivp.py` at commit
 * e29dcb65a2040f04819b426a04b60d44a8f69c04 (BSD-3-Clause, Copyright (c)
 * 2001-2002 Enthought, Inc. 2003, SciPy Developers).
 */
export const CONDITION_EDGE: number = 4 * Number.EPSILON;
