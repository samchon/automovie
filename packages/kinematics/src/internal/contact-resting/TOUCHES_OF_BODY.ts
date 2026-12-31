/**
 * Contact discovery uses the compile budget introduced for stabilization in #7528.
 * Each body contributes eight rounds to one shared allowance. A cut carries
 * the count forward, and retiming starts another search. A release can also
 * consume a round without adding a contact.
 *
 * This bounds work even when bounces accumulate in finite time. No spatial
 * tolerance gives a physical limit on their number. At exhaustion the last
 * played motion stands and any unresolved meeting or release is reported.
 */
export const TOUCHES_OF_BODY: number = 8;
