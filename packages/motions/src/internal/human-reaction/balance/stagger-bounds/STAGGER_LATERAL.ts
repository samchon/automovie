/**
 * Ratios of a sideways push's first step with the unloaded leg.
 *
 * Against a forward or backward step, the time to foot-off is 20% shorter and
 * the swing 70% longer on average (Maki, McIlroy and Perry 1996, J Biomech
 * 29:343, abstract at https://manuscript.isc.ac/Inventory/10/450275.htm). The
 * ratios, not the abstract's absolute 90 ms and 110 ms, scale this model's
 * forward and backward times (`REACTION`, `TRANSFER` and `STEP_TIME`), which
 * come from another cohort and paradigm (Cyr's and Telonio's
 * lean-and-release). The 20% longer step is not applied: `STEP_LENGTH`
 * already bounds the longest step, and an average step's lengthening says
 * nothing of the longest.
 */
export const STAGGER_LATERAL: Readonly<Record<LATERALEntryItem, number>> = {
  footOff: 0.8,
  swing: 1.7,
};

/**
 * The alternatives of `LATERALEntryItem`'s site.
 */
type LATERALEntryItem = "footOff" | "swing";
