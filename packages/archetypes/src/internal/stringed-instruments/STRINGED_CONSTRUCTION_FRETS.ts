/*
 * How createInstrument builds its stringed instruments: a steel-string
 * guitar and a violin, each lying on its back with its neck toward `+X`.
 *
 * Fret positions follow equal temperament: the `n`th fret stands `scale (1 -
 * 2^(-n/12))` from the nut, since each fret shortens the sounding string by a
 * semitone's ratio, the twelfth root of two. Every string, fret and grip is
 * placed from the makers' and luthiers' read sizes; the estimates below size
 * only parts no act reads.
 */
/**
 * A steel-string guitar's frets, as the Martin D-28 has them.
 */
export const STRINGED_CONSTRUCTION_FRETS: number = 20;
