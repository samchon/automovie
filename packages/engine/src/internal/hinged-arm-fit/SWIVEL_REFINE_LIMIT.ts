/**
 * The most probes of one refinement: Brent takes at most about twice golden
 * section's probes to the same width, and golden section's own count for the
 * deepest tolerance a near fit asks is far below this.
 */
export const SWIVEL_REFINE_LIMIT: number = 200;
