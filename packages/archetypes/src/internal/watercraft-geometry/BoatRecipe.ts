import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "../../vehicles/constants/BOAT_BANDS";

/*
 * The recipe values AutoMovieArchetypeBoat publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BoatRecipe {
  /*
   * The gunwale's rail where a boarding hand takes it, metres across: a
   * construction estimate, read by the grasp as the bar's width. Searched for
   * #3497 without a read figure, with the thwart's width below.
   */
  export const RAIL: number = 0.04;

  /*
   * A thwart's depth fore and aft, metres: a construction estimate. Searched
   * for #3497 without a read figure: traditional skiff and Whitehall thwart
   * widths; the one plan found (a sea skiff's on Scribd) is garbled past
   * confirming, and forum posts are no measurement.
   */
  export const THWART: number = 0.23;

  /*
   * A transom's width as a share of the beam: a construction estimate no act
   * reads beyond the stern seat's width.
   */
  export const TRANSOM: number = 0.6;

  /*
   * The hull's other construction estimates, which no plan read gives (searched
   * for #3497 with `THWART` and `RAIL`) and which the picture shows; `floor`
   * and `seats` also size the surface people stand on and the seats they sit
   * on, so those are provisional:
   *
   * - `bottom`: the bottom board's share of the beam and of the length, and its
   *   thickness in metres.
   * - `floor`: the floorboards' share of the beam and of the length, and their
   *   thickness in metres, laid on the bottom board.
   * - `post`: the stem's and a canoe's sternpost's square section, metres.
   * - `plank`, `transom`: the side panels' and the transom's thickness, metres.
   * - `seat`: a thwart board's thickness, metres.
   * - `ledge`: the bow's and the stern's step along the boat, metres, centred
   *   half of it inside the end.
   * - `seats`: each seat's width as a share of the beam where it stands: a
   *   rowboat's rowing and forward thwarts, a canoe's bow and stern seats, and
   *   a launch's thwarts.
   */
  export const ESTIMATES: Readonly<AutoMovieArchetypeBoat.IEstimates> = {
    bottom: { beam: 0.6, length: 0.85, thickness: 0.03 },
    floor: { beam: 0.5, length: 0.6, thickness: 0.02 },
    post: 0.04,
    plank: 0.025,
    transom: 0.03,
    seat: 0.03,
    ledge: 0.1,
    seats: {
      rowing: 0.95,
      forward: 0.8,
      canoeBow: 0.6,
      canoeStern: 0.7,
      launch: 0.9,
    },
  };

  /*
   * The oar's pivot above the gunwale, metres, a provisional value: the
   * oarlock's own height, not read; WoodenBoat's oar geometry table measures
   * the freeboard to the lock's bottom only. Searched for #3497 without a
   * figure: Angus's fixed-seat rowing geometry (Small Craft Advisor, 6 February
   * 2023) says only that mounting blocks can raise the oarlocks "a couple of
   * inches" above the gunwales; oarlock makers' listings (Sawyer, NRS, Sea-Dog,
   * Perko) give the shank's length, the horns' opening and the socket's size,
   * not the throat's height above the socket.
   */
  export const LOCK: number = 0.05;

  /*
   * A canoe's and a launch's draft, metres, a provisional value each: no source
   * read gives a canoe's (searched for #3497: makers' and dealers'
   * specification pages of Nova Craft, Wenonah, Old Town, Swift and Northstar
   * canoes state length, beam, depth and capacity, not draft; Paddling
   * Magazine's sizing guide gives freeboard under load, not draft); the launch
   * takes the Royal Navy 32 ft cutter's 18 in
   * (https://bmpt.org.uk/pnbpt_historic_boats/32-Ft-Naval-Cutter/index.htm), a
   * boat of its size, since the Peake boat's is not given. A rowboat draws its
   * own band.
   */
  export const DRAFT: Readonly<Record<AutoMovieArchetypeBoat.Kind, number>> = {
    rowboat: 0.15,
    canoe: 0.1,
    launch: 18 * AutoMovieArchetypeUnits.INCH,
  };

  /*
   * A rowboat's places no source read gives, each provisional: the forward
   * thwart's distance ahead of the rowing thwart, taken as the 32 in a
   * single-banked Navy boat's thwarts stand apart (USNI Proceedings, June
   * 1890), and the stern seat's front edge ahead of the transom. The oarlocks
   * stand amidships. The source to read is a rowboat's plan sheet. Searched for
   * #3497 without a figure: Whitehall plans' stern sheets and thwarts; the plan
   * sellers' pages (Glen-L, Bear Mountain's Ontario Whitehall, Mystic Seaport's
   * Llynholm and livery Whitehalls, Selway-Fisher) list the sheets and the
   * hull's dimensions only.
   */
  export const ROWBOAT: Readonly<AutoMovieArchetypeBoat.IRowboat> = {
    forward: 32 * AutoMovieArchetypeUnits.INCH,
    stern: 0.6,
  };

  /*
   * A canoe's seats' front edges from its middle, metres, each provisional: the
   * bow seat's 40 in ahead and the stern seat's 50 in astern, the middle of 48
   * to 52 in, as a builder quotes a 16 ft Chestnut Prospector's plans
   * (https://forums.wcha.org/threads/chestnut-prospector-stripper-seats.2027);
   * the source to read is the plans. Searched for #3497 without a maker's
   * figure: the Nova Craft Prospector 16's seat stations; owners' forums give
   * solo seats only, and the tandem rule they quote (the stern seat's front
   * edge as far aft as the bow seat's is forward) is no measurement.
   */
  export const CANOE: Readonly<AutoMovieArchetypeBoat.ICanoe> = {
    bow: 40 * AutoMovieArchetypeUnits.INCH,
    stern: 50 * AutoMovieArchetypeUnits.INCH,
  };

  /*
   * The launch's thwarts: five, 28 in apart and 7 in below the gunwale, the
   * Peake boat's (USNI Proceedings, June 1890).
   */
  export const LAUNCH: Readonly<AutoMovieArchetypeBoat.ILaunch> = {
    thwarts: 5,
    room: 28 * AutoMovieArchetypeUnits.INCH,
    below: 7 * AutoMovieArchetypeUnits.INCH,
  };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeBoat.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    beam: "m",
    depth: "m",
    draft: "m",
    endHeight: "m",
    seatHeight: "m",
    bladeLength: "m",
    bladeWidth: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBoat.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BOAT_BANDS;

  /*
   * The distance the boat covers each stroke, metres, a provisional value: no
   * source read gives a fixed-seat rowboat's; the source to read is a measured
   * distance per stroke of one, or one boat's speed and stroke rate measured
   * together. Searched for #3497 without a figure: fixed-seat distance per
   * stroke for skiffs, gigs and whalers; Cornish pilot gig stroke rate and
   * speed; Whitehall strokes a minute and knots (only guesses and marketing);
   * Navy whaleboat and cutter pulling drill; Agius et al. 2023, The Kinematics
   * of Fixed-Seat Rowing (Bioengineering 10(7):774), which measures the body
   * only; USNI Proceedings June 1890, Navy Boats, which gives no speed under
   * oars.
   */
  export const STROKE: number = 3;

  /*
   * The stroke rate's range inside which Kleshnev measured the drive's share,
   * strokes a minute (ISBS 1996, p. 321).
   */
  export const RATES: readonly [number, number] = [26, 36.5];

  /*
   * Kleshnev's rhythm, the drive's share of the stroke cycle linear in the
   * stroke rate, 0.84 r + 25.1 percent (ISBS 1996, p. 321): the share per stroke
   * a minute and the share at none.
   */
  export const RHYTHM: Readonly<{ slope: number; intercept: number }> = {
    slope: 0.0084,
    intercept: 0.251,
  };

  /*
   * The stroke rate at a speed.
   *
   * @param speed The boat's speed, metres per second.
   * @returns Strokes a minute.
   */
  export function rate(speed: number): number {
    return (60 * speed) / STROKE;
  }

  /*
   * The drive's share of the stroke cycle at a stroke rate: Kleshnev's rhythm,
   * 0.84 r + 25.1 percent, the rate held inside the measured range.
   *
   * @param strokes The stroke rate, strokes a minute.
   * @returns The share, 0 to 1.
   */
  export function drive(strokes: number): number {
    const r: number = Math.min(Math.max(strokes, RATES[0]), RATES[1]);
    return RHYTHM.slope * r + RHYTHM.intercept;
  }
}
