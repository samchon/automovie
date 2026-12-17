/**
 * The most reads one placed preparation journals for its settlement check
 * (`prepareHumanReadJournal`).
 *
 * It bounds the values a placed action keeps until settlement. A preparation
 * that reads more is prepared again in settlement, as one that reads a reader
 * the journal cannot read again is.
 */
export const HUMAN_READ_JOURNAL_LIMIT: number = 4096;
