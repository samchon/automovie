/*
 * The floor rise's authored posture keys and reference duration. The support
 * planner's assist and the rise transition both seed their stances with them,
 * so they live apart from either planner; keep this module free of planners.
 */

/**
 * The share of the trained young adult's supine-to-stand time a body takes,
 * seconds (Ulbrich et al. 2000: 2.6 s).
 */
export const GET_UP_SECONDS: number = 2.6;
