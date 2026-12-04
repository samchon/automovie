/**
 * A sideways push's first step with the leg it unloads, against a forward or
 * backward step's: the time to foot-off from the push 20% shorter and the
 * swing 70% longer, on average (Maki, McIlroy and Perry 1996, J Biomech
 * 29:343, read as its abstract,
 * https://manuscript.isc.ac/Inventory/10/450275.htm; 96% of the stepping
 * responses to lateral destabilisation swung the unloaded leg, which lifts
 * much sooner but swings a longer and more complex path). The ratios, not the
 * abstract's absolute 90 ms and 110 ms, are applied to this model's own
 * forward and backward times (the reaction and the weight shift, `REACTION`
 * and `TRANSFER`, and the mean of the forward and backward swing,
 * `STEP_TIME`): those times come from another cohort and paradigm (Cyr's and
 * Telonio's lean-and-release) than Maki's platform, and the ratio carries the
 * lateral push's effect between them where a fixed difference would not.
 * Their step-length effect, 20% longer, is not applied: the measured longest
 * steps (`STEP_LENGTH`) bound a step already, and an average step's
 * lengthening says nothing of the longest.
 */
export const STAGGER_LATERAL: Readonly<Record<LATERALEntryItem, number>> = {
  footOff: 0.8,
  swing: 1.7,
};

/*
 * The alternatives of `LATERALEntryItem`'s site.
 */
type LATERALEntryItem = "footOff" | "swing";
