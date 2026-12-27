/**
 * Mean women's then men's heads, mm: each landmark's horizontal distance from
 * the back of the head, then its vertical distance from the top, with the head
 * in the Frankfort plane (Gordon et al. 1989, NATICK/TR-89/044, headboard
 * measurements H10 to H46, pp. 486-557; 2,208 women and 1,774 men). The same
 * people's mean head length is that of `HUMAN_MEASURE_TABLE`. Of infraorbitale only
 * the horizontal distance is read.
 */
export const HUMAN_HEADBOARD_MEANS = [
  {
    glabella: [191, 88.3],
    frontotemporale: [166.1, 84],
    zygofrontale: [162.2, 98.3],
    sellion: [189, 105.3],
    subnasale: [195.7, 152.8],
    stomion: [193.1, 175.1],
    promenton: [187.6, 203],
    menton: [173.3, 217.6],
    tragion: [97.4, 123.5],
    infraorbitaleAhead: 78.7,
    ectocanthus: [153.5, 111.5],
    zygion: [128.5, 126.3],
    gonion: [106.4, 181.9],
  },
  {
    glabella: [199.7, 96.2],
    frontotemporale: [174.5, 90.4],
    zygofrontale: [171.2, 106.3],
    sellion: [197, 112],
    subnasale: [203.5, 161.9],
    stomion: [199.4, 186.3],
    promenton: [194.2, 216.8],
    menton: [182.4, 232],
    tragion: [98.9, 131],
    infraorbitaleAhead: 81.9,
    ectocanthus: [160.1, 118.2],
    zygion: [132.6, 131.2],
    gonion: [117.6, 197.9],
  },
] as const;
