import type { IAutoMovieFont } from "@automovie/interface";

/**
 * A small font as decoded from its TrueType bytes, so engine typography
 * tests need no font file or decoder.
 *
 * Units per em 1000, ascender 800, descender -200 and line gap 0. Space
 * advances 250 with no outline; `L` advances 600 with one clockwise contour of
 * area 100 000 units^2; `O` advances 700 with an outer contour and a hole
 * drawn with off-curve corners, whose exact areas are 350 000 and 100 000
 * units^2; `.` advances 200; `Ö` composes `O` and two dots; `+` advances 600
 * as two crossing bars. One kerning pair gives L-O -50 units.
 */
export function syntheticFont(): IAutoMovieFont {
  return {
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    lineGap: 0,
    glyphs: [
    {
      codePoint: 0x0020,
      advance: 250,
      contours: [],
    },
    {
      codePoint: 0x002B,
      advance: 600,
      contours: [
        [
          { start: [250,0], control: [250,300], end: [250,600] },
          { start: [250,600], control: [300,600], end: [350,600] },
          { start: [350,600], control: [350,300], end: [350,0] },
          { start: [350,0], control: [300,0], end: [250,0] },
        ],
        [
          { start: [0,250], control: [0,300], end: [0,350] },
          { start: [0,350], control: [300,350], end: [600,350] },
          { start: [600,350], control: [600,300], end: [600,250] },
          { start: [600,250], control: [300,250], end: [0,250] },
        ],
      ],
    },
    {
      codePoint: 0x002E,
      advance: 200,
      contours: [
        [
          { start: [50,0], control: [0,0], end: [0,50] },
          { start: [0,50], control: [0,100], end: [50,100] },
          { start: [50,100], control: [100,100], end: [100,50] },
          { start: [100,50], control: [100,0], end: [50,0] },
        ],
      ],
    },
    {
      codePoint: 0x004C,
      advance: 600,
      contours: [
        [
          { start: [100,0], control: [100,350], end: [100,700] },
          { start: [100,700], control: [150,700], end: [200,700] },
          { start: [200,700], control: [200,400], end: [200,100] },
          { start: [200,100], control: [350,100], end: [500,100] },
          { start: [500,100], control: [500,50], end: [500,0] },
          { start: [500,0], control: [300,0], end: [100,0] },
        ],
      ],
    },
    {
      codePoint: 0x004F,
      advance: 700,
      contours: [
        [
          { start: [350,0], control: [50,0], end: [50,350] },
          { start: [50,350], control: [50,700], end: [350,700] },
          { start: [350,700], control: [650,700], end: [650,350] },
          { start: [650,350], control: [650,0], end: [350,0] },
        ],
        [
          { start: [350,150], control: [500,150], end: [500,350] },
          { start: [500,350], control: [500,550], end: [350,550] },
          { start: [350,550], control: [200,550], end: [200,350] },
          { start: [200,350], control: [200,150], end: [350,150] },
        ],
      ],
    },
    {
      codePoint: 0x00D6,
      advance: 700,
      contours: [
        [
          { start: [350,0], control: [50,0], end: [50,350] },
          { start: [50,350], control: [50,700], end: [350,700] },
          { start: [350,700], control: [650,700], end: [650,350] },
          { start: [650,350], control: [650,0], end: [350,0] },
        ],
        [
          { start: [350,150], control: [500,150], end: [500,350] },
          { start: [500,350], control: [500,550], end: [350,550] },
          { start: [350,550], control: [200,550], end: [200,350] },
          { start: [200,350], control: [200,150], end: [350,150] },
        ],
        [
          { start: [175,760], control: [150,760], end: [150,810] },
          { start: [150,810], control: [150,860], end: [175,860] },
          { start: [175,860], control: [200,860], end: [200,810] },
          { start: [200,810], control: [200,760], end: [175,760] },
        ],
        [
          { start: [500,760], control: [450,760], end: [462.5,810] },
          { start: [462.5,810], control: [475,860], end: [525,860] },
          { start: [525,860], control: [575,860], end: [562.5,810] },
          { start: [562.5,810], control: [550,760], end: [500,760] },
        ],
      ],
    },
    ],
    kerning: [{ left: 76, right: 79, value: -50 }],
    fsType: 8,
    names: {
      family: "Synthetic Block",
      licenseDescription: "Built in test code; no rights reserved",
      licenseUrl: "urn:automovie:synthetic-font"
    },
  };
}
